from __future__ import annotations

import json
import os
import re
from typing import Any

import httpx

from .extractors import ExtractedDocument


def ai_status() -> dict[str, Any]:
    key = os.getenv("LLM_API_KEY", "").strip()
    model = os.getenv("LLM_MODEL", "").strip()
    base_url = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    return {
        "configured": bool(key and model),
        "model": model or None,
        "baseUrl": base_url if key and model else None,
    }


def _representative_material(document: ExtractedDocument, max_chars: int = 42000) -> str:
    sections = document.sections
    if not sections:
        return ""
    per_section = max(600, min(2200, max_chars // len(sections)))
    selected = []
    for section in sections:
        excerpt = re.sub(r"\s+", " ", section.text).strip()[:per_section]
        selected.append(f"## {section.title}（{section.locator}）\n{excerpt}")
        if sum(len(item) for item in selected) >= max_chars:
            break
    return "\n\n".join(selected)[:max_chars]


def _json_from_text(text: str) -> dict:
    text = text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    start, end = text.find("{"), text.rfind("}")
    if start < 0 or end <= start:
        raise ValueError("模型没有返回 JSON 对象。")
    return json.loads(text[start : end + 1])


async def enhance_with_ai(document: ExtractedDocument, base: dict) -> dict:
    status = ai_status()
    if not status["configured"]:
        raise ValueError("AI 模式尚未配置：请设置 LLM_API_KEY 和 LLM_MODEL。")
    material = _representative_material(document)
    compact_base = {
        "title": base["title"],
        "overview": base["overview"],
        "concepts": base["concepts"],
        "themes": base["themes"],
        "exercises": base["exercises"],
        "quiz": base["quiz"],
    }
    prompt = f"""
你是一名严谨的中文学习设计师。请基于下面的材料摘录，改进现有的学习网页数据。

要求：
1. 只使用材料中能得到的信息，不补充外部事实。
2. 每个核心概念必须带 sourceRef，引用现有章节或页码标记。
3. 输出严格 JSON，不要 Markdown，不要额外解释。
4. 保持字段结构：overview、themes、concepts、exercises、quiz、reviewQuestions。
5. overview 包含 oneSentence、summary、readingGuide、estimatedMinutes。
6. concepts 6–10 个，每项包含 name、explanation、sourceRef、connections。
7. exercises 4–6 个，每项包含 title、type、duration、instruction、evidence。
8. quiz 4–6 题，每项包含 question、options、answer（从 0 开始）、explanation、sourceRef。
9. 面向普通读者，语言准确、具体、避免空洞口号。

现有数据：
{json.dumps(compact_base, ensure_ascii=False)}

材料摘录：
{material}
""".strip()
    base_url = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    headers = {
        "Authorization": f"Bearer {os.environ['LLM_API_KEY']}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": os.environ["LLM_MODEL"],
        "messages": [
            {"role": "system", "content": "你把材料变成有出处的结构化学习网页数据。"},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.25,
        "response_format": {"type": "json_object"},
    }
    async with httpx.AsyncClient(timeout=180) as client:
        response = await client.post(f"{base_url}/chat/completions", headers=headers, json=payload)
        if response.status_code >= 400:
            message = response.text[:500]
            raise ValueError(f"模型接口返回 {response.status_code}：{message}")
        result = response.json()
    content = result["choices"][0]["message"]["content"]
    enhanced = _json_from_text(content)
    expected_types = {
        "overview": dict,
        "themes": list,
        "concepts": list,
        "exercises": list,
        "quiz": list,
        "reviewQuestions": list,
    }
    for key, expected_type in expected_types.items():
        if key in enhanced and isinstance(enhanced[key], expected_type):
            base[key] = enhanced[key]
    base["generationMode"] = "ai"
    base["source"]["warnings"] = list(base["source"].get("warnings", []))
    base["source"]["warnings"].append("AI 归纳可能出错；重要结论仍应按出处回到原材料核验。")
    return base
