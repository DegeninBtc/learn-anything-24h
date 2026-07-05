from __future__ import annotations

import asyncio
import json
import mimetypes
import os
from hashlib import sha1
from pathlib import Path
from typing import Any
from urllib.parse import urlparse, urlunparse

import httpx
import websockets
from fastapi import WebSocket, WebSocketDisconnect


DEFAULT_BASE_URL = "http://127.0.0.1:8001"
TRUE_VALUES = {"1", "true", "yes", "on"}
FALSE_VALUES = {"0", "false", "no", "off"}


def _mode() -> str:
    value = os.getenv("DEEPTUTOR_ENABLED", "auto").strip().lower()
    if value in TRUE_VALUES:
        return "on"
    if value in FALSE_VALUES:
        return "off"
    return "auto"


def _base_url() -> str:
    return os.getenv("DEEPTUTOR_BASE_URL", DEFAULT_BASE_URL).strip().rstrip("/")


def _timeout() -> httpx.Timeout:
    seconds = float(os.getenv("DEEPTUTOR_TIMEOUT_SECONDS", "30"))
    return httpx.Timeout(max(5.0, seconds), connect=min(2.0, max(0.3, seconds)))


def _headers() -> dict[str, str]:
    token = os.getenv("DEEPTUTOR_API_TOKEN", "").strip()
    return {"Authorization": f"Bearer {token}"} if token else {}


def build_kb_name(material_id: str) -> str:
    """Return a stable ASCII-only DeepTutor knowledge-base name."""
    digest = sha1(material_id.encode("utf-8")).hexdigest()[:16]
    return f"fold-{digest}"


def configured_status() -> dict[str, Any]:
    mode = _mode()
    return {
        "enabled": mode != "off",
        "mode": mode,
        "reachable": False,
        "baseUrl": _base_url(),
        "message": (
            "DeepTutor 集成已关闭。"
            if mode == "off"
            else "尚未检测 DeepTutor 服务。"
        ),
    }


async def probe_deeptutor() -> dict[str, Any]:
    status = configured_status()
    if not status["enabled"]:
        return status

    try:
        async with httpx.AsyncClient(
            headers=_headers(),
            timeout=httpx.Timeout(4.0, connect=1.0),
        ) as client:
            response = await client.get(f"{_base_url()}/api/v1/system/status")
            response.raise_for_status()
            payload = response.json()
            if not isinstance(payload, dict):
                raise ValueError("DeepTutor 状态响应格式不正确。")
    except (httpx.HTTPError, ValueError) as exc:
        status["message"] = f"DeepTutor 未连接：{exc}"
        return status

    status.update(
        {
            "reachable": True,
            "message": "DeepTutor 服务已连接。",
            "version": payload.get("version"),
        }
    )
    return status


def _state_from_kb(item: dict[str, Any]) -> str:
    raw = str(item.get("status") or "").lower()
    progress = item.get("progress") if isinstance(item.get("progress"), dict) else {}
    stage = str(progress.get("stage") or "").lower()
    if raw == "ready" or stage == "completed":
        return "ready"
    if raw == "error" or stage == "error":
        return "error"
    return "indexing"


async def sync_material(
    material_id: str,
    source_path: Path,
) -> dict[str, Any]:
    """Create or reuse the DeepTutor KB for one material."""
    kb_name = build_kb_name(material_id)
    base = {
        "provider": "deeptutor",
        "kbName": kb_name,
        "state": "unavailable",
        "message": "DeepTutor 服务尚未连接。",
    }
    status = await probe_deeptutor()
    if not status["enabled"]:
        return {
            **base,
            "state": "disabled",
            "message": status["message"],
        }
    if not status["reachable"]:
        return {**base, "message": status["message"]}
    if not source_path.exists() or not source_path.is_file():
        return {
            **base,
            "state": "error",
            "message": "没有找到可供 DeepTutor 建库的材料副本。",
        }

    try:
        async with httpx.AsyncClient(headers=_headers(), timeout=_timeout()) as client:
            response = await client.get(f"{_base_url()}/api/v1/knowledge/list")
            response.raise_for_status()
            items = response.json()
            existing = next(
                (
                    item
                    for item in items
                    if isinstance(item, dict) and item.get("name") == kb_name
                ),
                None,
            )
            if existing:
                state = _state_from_kb(existing)
                return {
                    **base,
                    "state": state,
                    "message": (
                        "DeepTutor 知识库已就绪。"
                        if state == "ready"
                        else "DeepTutor 正在处理材料。"
                    ),
                }

            mime_type = mimetypes.guess_type(source_path.name)[0] or "text/markdown"
            with source_path.open("rb") as source:
                response = await client.post(
                    f"{_base_url()}/api/v1/knowledge/create",
                    data={"name": kb_name},
                    files={"files": (source_path.name, source, mime_type)},
                )
            response.raise_for_status()
            payload = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        return {
            **base,
            "state": "error",
            "message": f"DeepTutor 知识库同步失败：{exc}",
        }

    return {
        **base,
        "state": "indexing",
        "taskId": payload.get("task_id"),
        "message": "材料已发送给 DeepTutor，正在建立知识库。",
    }


def _websocket_url() -> str:
    parsed = urlparse(_base_url())
    scheme = "wss" if parsed.scheme == "https" else "ws"
    path = f"{parsed.path.rstrip('/')}/api/v1/ws"
    return urlunparse((scheme, parsed.netloc, path, "", "", ""))


def _prepare_client_message(raw: str, kb_name: str) -> str:
    payload = json.loads(raw)
    if not isinstance(payload, dict):
        raise ValueError("WebSocket 消息必须是 JSON 对象。")
    if payload.get("type") in {"message", "start_turn"}:
        payload["knowledge_bases"] = [kb_name]
        payload.setdefault("capability", "chat")
        payload.setdefault("language", "zh")
        payload.setdefault("tools", [])
        payload.setdefault("config", {})
        payload.setdefault("notebook_references", [])
        payload.setdefault("history_references", [])
        payload.setdefault("attachments", [])
        payload.setdefault("skills", [])
    return json.dumps(payload, ensure_ascii=False)


async def bridge_websocket(
    client_socket: WebSocket,
    *,
    kb_name: str,
) -> None:
    """Proxy one browser conversation to DeepTutor's unified WebSocket."""
    await client_socket.accept()
    status = await probe_deeptutor()
    if not status["reachable"]:
        await client_socket.send_json(
            {
                "type": "error",
                "content": status["message"],
                "metadata": {"turn_terminal": True},
            }
        )
        await client_socket.close(code=1013)
        return

    headers = _headers() or None
    try:
        async with websockets.connect(
            _websocket_url(),
            additional_headers=headers,
            open_timeout=6,
            close_timeout=3,
            max_size=8 * 1024 * 1024,
        ) as upstream:
            await client_socket.send_json(
                {
                    "type": "connected",
                    "kbName": kb_name,
                    "content": "已连接 DeepTutor。",
                }
            )

            async def browser_to_deeptutor() -> None:
                while True:
                    raw = await client_socket.receive_text()
                    await upstream.send(_prepare_client_message(raw, kb_name))

            async def deeptutor_to_browser() -> None:
                async for raw in upstream:
                    await client_socket.send_text(raw)

            tasks = {
                asyncio.create_task(browser_to_deeptutor()),
                asyncio.create_task(deeptutor_to_browser()),
            }
            done, pending = await asyncio.wait(
                tasks,
                return_when=asyncio.FIRST_COMPLETED,
            )
            for task in pending:
                task.cancel()
            for task in done:
                task.result()
    except WebSocketDisconnect:
        return
    except Exception as exc:
        try:
            await client_socket.send_json(
                {
                    "type": "error",
                    "content": f"DeepTutor 连接中断：{exc}",
                    "metadata": {"turn_terminal": True},
                }
            )
        except Exception:
            pass
    finally:
        try:
            await client_socket.close()
        except Exception:
            pass
