from __future__ import annotations

import os
from pathlib import Path

import httpx
from fastapi import FastAPI, File, Form, HTTPException, UploadFile, WebSocket
from fastapi.responses import HTMLResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, HttpUrl

from .ai_provider import ai_status, enhance_with_ai
from .deeptutor_client import bridge_websocket, probe_deeptutor, sync_material
from .exporter import export_html
from .extractors import SUPPORTED_EXTENSIONS, extract_bytes, extract_url
from .pipeline import generate_offline
from .store import (
    delete_material,
    list_materials,
    load_material,
    resolve_source_file,
    save_material,
    save_source_file,
)


ROOT = Path(__file__).resolve().parents[1]
FRONTEND_DIST = ROOT / "frontend" / "dist"
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_MB", "25")) * 1024 * 1024

app = FastAPI(title="Material Learning Studio", version="0.1.0")


class UrlRequest(BaseModel):
    url: HttpUrl
    mode: str = "auto"


def _validate_mode(mode: str) -> str:
    if mode not in {"auto", "offline", "ai"}:
        raise HTTPException(400, "生成模式必须是 auto、offline 或 ai。")
    return mode


async def _generate(document, mode: str) -> dict:
    base = generate_offline(document)
    should_use_ai = mode == "ai" or (mode == "auto" and ai_status()["configured"])
    if should_use_ai:
        try:
            base = await enhance_with_ai(document, base)
        except Exception as exc:
            if mode == "ai":
                raise HTTPException(502, f"AI 生成失败：{exc}") from exc
            base["source"]["warnings"].append(f"AI 生成失败，已回退到离线模式：{exc}")
    normalized_source = _document_markdown(document).encode("utf-8")
    base["source"]["ragArchive"] = save_source_file(
        base["id"],
        "rag-source.md",
        normalized_source,
    )
    base["tutor"] = await sync_material(
        base["id"],
        resolve_source_file(base),
    )
    save_material(base)
    return base


def _document_markdown(document) -> str:
    lines = [f"# {document.title}", ""]
    for section in document.sections:
        lines.extend(
            [
                f"## {section.title}",
                "",
                f"> 原文位置：{section.locator}",
                "",
                section.text,
                "",
            ]
        )
    return "\n".join(lines)


def _learning_data_markdown(data: dict) -> str:
    """Build a limited RAG source when an older project has no archived file."""
    lines = [f"# {data.get('title', '学习材料')}", ""]
    for chapter in data.get("chapters", []):
        lines.extend(
            [
                f"## {chapter.get('title', '未命名章节')}",
                "",
                f"> 原文位置：{chapter.get('sourceRef', '未标注')}",
                "",
                str(chapter.get("summary") or chapter.get("preview") or ""),
                "",
            ]
        )
        takeaways = chapter.get("takeaways") or []
        if takeaways:
            lines.extend(["### 要点", ""])
            lines.extend(f"- {item}" for item in takeaways)
            lines.append("")
    return "\n".join(lines)


@app.get("/api/health")
def health() -> dict:
    return {
        "ok": True,
        "ai": ai_status(),
        "supportedExtensions": sorted(SUPPORTED_EXTENSIONS),
        "maxUploadMb": MAX_UPLOAD_BYTES // (1024 * 1024),
    }


@app.get("/api/tutor/status")
async def tutor_status() -> dict:
    return await probe_deeptutor()


@app.get("/api/library")
def library() -> list[dict]:
    return list_materials()


@app.get("/api/library/{material_id}")
def material(material_id: str) -> dict:
    try:
        return load_material(material_id)
    except (FileNotFoundError, ValueError) as exc:
        raise HTTPException(404, "没有找到这份材料。") from exc


@app.delete("/api/library/{material_id}", status_code=204)
def remove_material(material_id: str) -> Response:
    try:
        delete_material(material_id)
    except (FileNotFoundError, ValueError) as exc:
        raise HTTPException(404, "没有找到这份材料。") from exc
    return Response(status_code=204)


@app.post("/api/generate")
async def generate_file(
    file: UploadFile = File(...),
    mode: str = Form("auto"),
) -> dict:
    _validate_mode(mode)
    filename = file.filename or "material.txt"
    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"文件超过 {MAX_UPLOAD_BYTES // (1024 * 1024)} MB。")
    try:
        document = extract_bytes(data, filename)
    except Exception as exc:
        raise HTTPException(422, str(exc)) from exc
    result = await _generate(document, mode)
    result["source"]["archive"] = save_source_file(result["id"], filename, data)
    save_material(result)
    return result


@app.post("/api/generate-url")
async def generate_from_url(request: UrlRequest) -> dict:
    _validate_mode(request.mode)
    try:
        document = await extract_url(str(request.url))
    except httpx.HTTPError as exc:
        raise HTTPException(422, f"网页抓取失败：{exc}") from exc
    except Exception as exc:
        raise HTTPException(422, str(exc)) from exc
    result = await _generate(document, request.mode)
    result["source"]["archive"] = result["source"]["ragArchive"]
    save_material(result)
    return result


@app.post("/api/library/{material_id}/tutor/sync")
async def sync_material_tutor(material_id: str) -> dict:
    try:
        data = load_material(material_id)
    except (FileNotFoundError, ValueError) as exc:
        raise HTTPException(404, "没有找到这份材料。") from exc
    try:
        source_path = resolve_source_file(data)
    except FileNotFoundError:
        fallback = _learning_data_markdown(data).encode("utf-8")
        if len(fallback) < 100:
            raise HTTPException(404, "没有找到这份材料的知识库源文件。")
        data.setdefault("source", {})["ragArchive"] = save_source_file(
            material_id,
            "rag-source.md",
            fallback,
        )
        warnings = data["source"].setdefault("warnings", [])
        note = "原始文件未归档；DeepTutor 使用已有章节摘要建立有限知识库。"
        if note not in warnings:
            warnings.append(note)
        source_path = resolve_source_file(data)
    except ValueError as exc:
        raise HTTPException(400, "材料的知识库源文件路径不合法。") from exc
    data["tutor"] = await sync_material(material_id, source_path)
    save_material(data)
    return data["tutor"]


@app.websocket("/api/tutor/ws/{material_id}")
async def tutor_websocket(websocket: WebSocket, material_id: str) -> None:
    try:
        data = load_material(material_id)
    except (FileNotFoundError, ValueError):
        await websocket.accept()
        await websocket.send_json(
            {
                "type": "error",
                "content": "没有找到这份材料。",
                "metadata": {"turn_terminal": True},
            }
        )
        await websocket.close(code=1008)
        return
    tutor = data.get("tutor") if isinstance(data.get("tutor"), dict) else {}
    kb_name = str(tutor.get("kbName") or "")
    if not kb_name:
        await websocket.accept()
        await websocket.send_json(
            {
                "type": "error",
                "content": "这份材料尚未同步到 DeepTutor。",
                "metadata": {"turn_terminal": True},
            }
        )
        await websocket.close(code=1008)
        return
    await bridge_websocket(websocket, kb_name=kb_name)


@app.get("/api/export/{material_id}")
def export_material(material_id: str) -> HTMLResponse:
    try:
        data = load_material(material_id)
    except (FileNotFoundError, ValueError) as exc:
        raise HTTPException(404, "没有找到这份材料。") from exc
    filename = f"{data.get('title', 'learning-site')}.html"
    encoded = filename.encode("utf-8")
    disposition = "attachment; filename*=UTF-8''" + __import__("urllib.parse").parse.quote_from_bytes(encoded)
    return HTMLResponse(
        export_html(data),
        headers={"Content-Disposition": disposition},
    )


@app.get("/api", response_class=HTMLResponse)
def api_root() -> str:
    return "<h1>Material Learning Studio API</h1><p>打开前端开发服务器使用生成器。</p>"


if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")
