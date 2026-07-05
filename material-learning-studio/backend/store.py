from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

from .exporter import export_html


ROOT = Path(__file__).resolve().parents[1]
LIBRARY_DIR = ROOT / "data" / "library"
PROJECTS_DIR = ROOT / "data" / "projects"
LIBRARY_DIR.mkdir(parents=True, exist_ok=True)
PROJECTS_DIR.mkdir(parents=True, exist_ok=True)


def _safe_id(material_id: str) -> str:
    if not re.fullmatch(r"[0-9A-Za-z\u4e00-\u9fff-]{3,80}", material_id):
        raise ValueError("材料 ID 不合法。")
    return material_id


def _safe_filename(filename: str) -> str:
    name = Path(filename.replace("\\", "/")).name.strip()
    name = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", name)
    name = name.strip(" .")[:180]
    return name or "source.txt"


def save_source_file(material_id: str, filename: str, content: bytes) -> dict:
    """Persist source material inside its generated project directory."""
    safe_id = _safe_id(material_id)
    safe_name = _safe_filename(filename)
    source_dir = PROJECTS_DIR / safe_id / "source"
    source_dir.mkdir(parents=True, exist_ok=True)
    path = source_dir / safe_name
    path.write_bytes(content)
    return {
        "filename": safe_name,
        "relativePath": f"source/{safe_name}",
        "bytes": len(content),
    }


def resolve_source_file(data: dict, key: str = "ragArchive") -> Path:
    material_id = _safe_id(data["id"])
    source = data.get("source") if isinstance(data.get("source"), dict) else {}
    archive = source.get(key) if isinstance(source.get(key), dict) else None
    if not archive and key != "archive":
        archive = source.get("archive") if isinstance(source.get("archive"), dict) else None
    relative = str((archive or {}).get("relativePath") or "")
    if not relative:
        raise FileNotFoundError("材料没有保存可用于知识库的源文件。")
    project_dir = (PROJECTS_DIR / material_id).resolve()
    candidate = (project_dir / relative).resolve()
    try:
        candidate.relative_to(project_dir)
    except ValueError as exc:
        raise ValueError("材料源文件路径不合法。") from exc
    if not candidate.exists() or not candidate.is_file():
        raise FileNotFoundError(candidate)
    return candidate


def save_material(data: dict) -> Path:
    material_id = _safe_id(data["id"])
    path = LIBRARY_DIR / f"{material_id}.json"
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    _save_project_files(data)
    return path


def _save_project_files(data: dict) -> None:
    material_id = _safe_id(data["id"])
    project_dir = PROJECTS_DIR / material_id
    dialogue_dir = project_dir / "09_Codex对话"
    dialogue_dir.mkdir(parents=True, exist_ok=True)
    (project_dir / "index.html").write_text(export_html(data), encoding="utf-8")
    (project_dir / "content.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    (dialogue_dir / "ask_codex.md").write_text(
        f"# 与 Codex 继续学习《{data['title']}》\n\n{data.get('codexPrompt', '')}\n",
        encoding="utf-8",
    )
    manifest = {
        "topic": data["title"],
        "material_id": data["id"],
        "core_files": ["../content.json", "source_index.md"],
        "generation_mode": data.get("generationMode"),
        "answer_rules": [
            "区分材料事实、推测和建议",
            "重要结论标注章节或页码",
            "不确定时明确说明",
            "每次给出一个小练习",
        ],
    }
    (dialogue_dir / "context_manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    lines = [f"# 《{data['title']}》出处索引", ""]
    for index, citation in enumerate(data.get("citations", []), start=1):
        lines.extend(
            [
                f"## {index}. {citation.get('title', '未命名章节')}",
                f"- 位置：{citation.get('locator', '未标注')}",
                f"- 摘录：{citation.get('excerpt', '')}",
                "",
            ]
        )
    (dialogue_dir / "source_index.md").write_text("\n".join(lines), encoding="utf-8")


def load_material(material_id: str) -> dict:
    path = LIBRARY_DIR / f"{_safe_id(material_id)}.json"
    if not path.exists():
        raise FileNotFoundError(material_id)
    return json.loads(path.read_text(encoding="utf-8"))


def list_materials() -> list[dict]:
    items = []
    for path in LIBRARY_DIR.glob("*.json"):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            items.append(
                {
                    "id": data["id"],
                    "title": data["title"],
                    "subtitle": data.get("subtitle", ""),
                    "createdAt": data.get("createdAt"),
                    "generationMode": data.get("generationMode", "offline"),
                    "source": data.get("source", {}),
                    "overview": data.get("overview", {}),
                    "conceptCount": len(data.get("concepts", [])),
                    "chapterCount": len(data.get("chapters", [])),
                    "tutor": data.get("tutor", {}),
                }
            )
        except (json.JSONDecodeError, KeyError):
            continue
    return sorted(items, key=lambda item: item.get("createdAt") or "", reverse=True)


def delete_material(material_id: str) -> None:
    safe_id = _safe_id(material_id)
    path = LIBRARY_DIR / f"{safe_id}.json"
    if not path.exists():
        raise FileNotFoundError(material_id)
    path.unlink()
    project_dir = PROJECTS_DIR / safe_id
    if project_dir.exists() and project_dir.is_dir():
        shutil.rmtree(project_dir)
