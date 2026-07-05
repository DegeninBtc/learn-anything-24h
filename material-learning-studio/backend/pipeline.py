from __future__ import annotations

import math
import re
from collections import Counter
from datetime import datetime, timezone
from hashlib import sha1
from typing import Iterable

import jieba

from .extractors import ExtractedDocument, Section


ZH_STOPWORDS = {
    "我们", "你们", "他们", "自己", "这个", "那个", "这些", "那些", "一种", "一个",
    "没有", "可以", "不是", "就是", "因为", "所以", "但是", "而且", "如果", "已经",
    "进行", "通过", "对于", "关于", "其中", "这样", "这种", "什么", "如何", "为什么",
    "以及", "或者", "之后", "之前", "可能", "需要", "应该", "非常", "一些", "作者",
    "本书", "本文", "文章", "论文", "内容", "问题", "结果", "方法", "研究", "认为",
}
EN_STOPWORDS = {
    "the", "a", "an", "and", "or", "but", "of", "to", "in", "on", "for", "with",
    "as", "at", "by", "from", "that", "this", "these", "those", "is", "are", "was",
    "were", "be", "been", "being", "it", "its", "we", "you", "they", "he", "she",
    "can", "could", "should", "would", "may", "might", "not", "no", "do", "does",
}


def _sentences(text: str) -> list[str]:
    chunks = re.split(r"(?<=[。！？!?；;])\s*|\n+", text)
    return [re.sub(r"\s+", " ", item).strip() for item in chunks if 12 <= len(item.strip()) <= 420]


def _tokens(text: str) -> list[str]:
    chinese = re.search(r"[\u4e00-\u9fff]", text)
    if chinese:
        words = jieba.lcut(text, cut_all=False)
        return [
            word.strip()
            for word in words
            if 2 <= len(word.strip()) <= 12
            and re.search(r"[\u4e00-\u9fffA-Za-z]", word)
            and word.strip() not in ZH_STOPWORDS
            and not word.strip().isdigit()
        ]
    return [
        word.lower()
        for word in re.findall(r"[A-Za-z][A-Za-z'-]{2,}", text)
        if word.lower() not in EN_STOPWORDS
    ]


def _keyword_counts(document: ExtractedDocument) -> Counter[str]:
    counts = Counter(_tokens(document.text))
    for section in document.sections:
        for token in _tokens(section.title):
            counts[token] += 4
    return counts


def _best_sentences(text: str, keywords: Counter[str], limit: int = 3) -> list[str]:
    sentences = _sentences(text)
    if not sentences:
        compact = re.sub(r"\s+", " ", text).strip()
        return [compact[:220]] if compact else []
    top_words = {word for word, _ in keywords.most_common(36)}
    scored = []
    for index, sentence in enumerate(sentences):
        found = _tokens(sentence)
        keyword_score = sum(math.log1p(keywords.get(word, 0)) for word in found if word in top_words)
        length_bonus = 1.4 if 35 <= len(sentence) <= 180 else 0.6
        position_bonus = 1 / (1 + index * 0.08)
        scored.append((keyword_score * length_bonus + position_bonus, index, sentence))
    selected = sorted(scored, reverse=True)[:limit]
    return [sentence for _, _, sentence in sorted(selected, key=lambda item: item[1])]


def _excerpt_for_keyword(document: ExtractedDocument, keyword: str) -> tuple[str, str]:
    for section in document.sections:
        candidates = [sentence for sentence in _sentences(section.text) if keyword.lower() in sentence.lower()]
        if candidates:
            sentence = min(candidates, key=lambda item: abs(len(item) - 100))
            return sentence[:260], section.locator
    first = _best_sentences(document.text, Counter(), 1)
    return (first[0][:260] if first else "", "全文")


def _group_sections(sections: list[Section], max_groups: int = 24) -> list[list[Section]]:
    if len(sections) <= max_groups:
        return [[section] for section in sections]
    size = math.ceil(len(sections) / max_groups)
    return [sections[index : index + size] for index in range(0, len(sections), size)]


def _chapter_title(group: list[Section], index: int) -> str:
    if len(group) == 1:
        return group[0].title
    first, last = group[0], group[-1]
    if first.locator.startswith("第 ") and last.locator.startswith("第 "):
        return f"{first.locator}至{last.locator}"
    return f"{first.title} · {last.title}"


def _make_id(title: str, source_name: str) -> str:
    digest = sha1(f"{title}|{source_name}|{datetime.now(timezone.utc).isoformat()}".encode()).hexdigest()[:8]
    slug = re.sub(r"[^0-9A-Za-z\u4e00-\u9fff]+", "-", title).strip("-").lower()[:36]
    return f"{slug or 'material'}-{digest}"


def generate_offline(document: ExtractedDocument) -> dict:
    keywords = _keyword_counts(document)
    top_keywords = [word for word, count in keywords.most_common(18) if count >= 2][:12]
    if len(top_keywords) < 6:
        top_keywords = [word for word, _ in keywords.most_common(12)]

    overview_sentences = _best_sentences(document.text, keywords, 4)
    one_sentence = overview_sentences[0] if overview_sentences else f"这是一份关于“{document.title}”的学习材料。"
    summary = "".join(overview_sentences[:3])[:900]

    concepts = []
    for keyword in top_keywords[:10]:
        excerpt, locator = _excerpt_for_keyword(document, keyword)
        concepts.append(
            {
                "name": keyword,
                "explanation": excerpt,
                "sourceRef": locator,
                "connections": [item for item in top_keywords[:6] if item != keyword][:3],
            }
        )

    chapters = []
    for index, group in enumerate(_group_sections(document.sections)):
        combined = "\n\n".join(section.text for section in group)
        takeaways = _best_sentences(combined, keywords, 3)
        first_locator = group[0].locator
        last_locator = group[-1].locator
        source_ref = first_locator if first_locator == last_locator else f"{first_locator}–{last_locator}"
        chapters.append(
            {
                "id": f"chapter-{index + 1:02d}",
                "title": _chapter_title(group, index),
                "summary": "".join(takeaways[:2])[:640],
                "takeaways": takeaways,
                "sourceRef": source_ref,
                "preview": re.sub(r"\s+", " ", combined)[:360],
            }
        )

    themes = []
    concept_names = [item["name"] for item in concepts]
    for index in range(0, min(9, len(concept_names)), 3):
        names = concept_names[index : index + 3]
        themes.append(
            {
                "title": " · ".join(names),
                "description": f"阅读时观察 {('、'.join(names))} 如何共同构成材料的论述。",
                "concepts": names,
            }
        )

    exercises = [
        {
            "title": "三句话抓主线",
            "type": "理解",
            "duration": 15,
            "instruction": "分别写出：材料表面在谈什么、真正想解决什么、它与你有什么关系。每句话不超过 40 字。",
            "evidence": "得到三句不依赖原文也能说清楚的话。",
        },
        {
            "title": "概念教回练习",
            "type": "表达",
            "duration": 25,
            "instruction": f"从 {('、'.join(concept_names[:5])) or '核心概念'} 中选三个，不看材料讲给一个没读过的人听。",
            "evidence": "每个概念都有解释、例子和一个容易混淆的边界。",
        },
        {
            "title": "章节证据卡",
            "type": "证据",
            "duration": 30,
            "instruction": "为三个重要结论分别找到出处，记录章节或页码，并说明证据如何支持结论。",
            "evidence": "三张包含“结论—出处—解释”的证据卡。",
        },
        {
            "title": "现实迁移实验",
            "type": "应用",
            "duration": 40,
            "instruction": "选择一个真实场景，把材料中的一个观点改写成今天可以执行的小动作。",
            "evidence": "一次执行记录，以及有效/无效的具体观察。",
        },
    ]

    quiz = []
    explanations = [item["explanation"] for item in concepts if item["explanation"]]
    for index, concept in enumerate(concepts[:6]):
        correct = concept["explanation"]
        distractors = [
            explanations[(index + offset) % len(explanations)]
            for offset in (1, 2, 3)
            if explanations and explanations[(index + offset) % len(explanations)] != correct
        ]
        options = [correct] + distractors
        options = list(dict.fromkeys(options))[:4]
        if len(options) < 2:
            continue
        shift = index % len(options)
        options = options[shift:] + options[:shift]
        quiz.append(
            {
                "question": f"哪一项最接近材料中“{concept['name']}”出现时的原意？",
                "options": options,
                "answer": options.index(correct),
                "explanation": f"答案对应 {concept['sourceRef']} 的原文语境。离线模式使用原文句子作为依据，建议回到出处复核。",
                "sourceRef": concept["sourceRef"],
            }
        )

    total_minutes = max(90, min(360, len(document.text) // 350))
    roadmap = [
        {"phase": "定向", "minutes": round(total_minutes * 0.12), "goal": "先知道材料要解决什么", "tasks": ["读概览", "写下三个预判问题"]},
        {"phase": "建图", "minutes": round(total_minutes * 0.36), "goal": "看清章节和概念关系", "tasks": ["按路线读章节", "标记核心概念"]},
        {"phase": "验证", "minutes": round(total_minutes * 0.28), "goal": "让理解回到原文证据", "tasks": ["完成证据卡", "做随堂测验"]},
        {"phase": "迁移", "minutes": round(total_minutes * 0.24), "goal": "把观点变成自己的行动", "tasks": ["完成迁移实验", "用三分钟讲清"]},
    ]
    citations = [
        {
            "title": chapter["title"],
            "locator": chapter["sourceRef"],
            "excerpt": chapter["preview"][:240],
        }
        for chapter in chapters
    ]
    reading_guide = (
        f"建议先读概览，再沿 {len(chapters)} 个内容单元建立结构；"
        "重要结论请点击出处回到原材料复核。"
    )
    created = datetime.now(timezone.utc).isoformat()
    codex_prompt = f"""你是我的学习教练。我正在学习《{document.title}》。

请优先使用这份学习项目中的 content.json 和 09_Codex对话/source_index.md 回答。
回答时：
1. 区分材料事实、你的推测和行动建议；
2. 重要结论标注章节或页码；
3. 不确定时明确说不确定，不用外部知识填补原文空白；
4. 先用问题检查我的理解，再给解释；
5. 每次最后给我一个 10–20 分钟能完成的小练习。

先问我：我现在想理解一个概念、梳理一章、做测验，还是把观点用于现实问题？"""
    return {
        "schemaVersion": 1,
        "id": _make_id(document.title, document.source_name),
        "title": document.title,
        "subtitle": "从原材料到可复习、可验证、可迁移的学习网页",
        "createdAt": created,
        "generationMode": "offline",
        "source": {
            "name": document.source_name,
            "type": document.source_type,
            "characters": len(document.text),
            "sectionCount": len(document.sections),
            "warnings": document.warnings,
        },
        "overview": {
            "oneSentence": one_sentence[:360],
            "summary": summary,
            "readingGuide": reading_guide,
            "estimatedMinutes": total_minutes,
        },
        "themes": themes,
        "concepts": concepts,
        "chapters": chapters,
        "roadmap": roadmap,
        "exercises": exercises,
        "quiz": quiz,
        "reviewQuestions": [
            "不看网页，你能用三句话说出材料的主线吗？",
            f"{('、'.join(concept_names[:3])) or '几个核心概念'} 之间是什么关系？",
            "哪条重要结论最需要回到原文重新核验？",
            "你准备把哪个观点放进一个真实场景中测试？",
        ],
        "citations": citations,
        "codexPrompt": codex_prompt,
    }
