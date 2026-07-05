from __future__ import annotations

import io
import re
import socket
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable
from urllib.parse import urlparse

import httpx
from bs4 import BeautifulSoup
from docx import Document as DocxDocument
from ebooklib import ITEM_DOCUMENT, epub
from pypdf import PdfReader


SUPPORTED_EXTENSIONS = {".pdf", ".epub", ".docx", ".txt", ".md", ".html", ".htm"}


@dataclass
class Section:
    title: str
    text: str
    locator: str


@dataclass
class ExtractedDocument:
    title: str
    source_name: str
    source_type: str
    sections: list[Section] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    @property
    def text(self) -> str:
        return "\n\n".join(section.text for section in self.sections if section.text.strip())


def _clean_text(value: str) -> str:
    value = value.replace("\x00", " ").replace("\r\n", "\n").replace("\r", "\n")
    value = re.sub(r"[ \t]+", " ", value)
    value = re.sub(r"\n[ \t]+", "\n", value)
    value = re.sub(r"\n{3,}", "\n\n", value)
    return value.strip()


def _title_from_name(name: str) -> str:
    title = Path(name).stem
    title = re.sub(r"[_-]+", " ", title).strip()
    return title or "未命名材料"


def _read_text_bytes(data: bytes) -> str:
    for encoding in ("utf-8-sig", "utf-8", "gb18030", "big5"):
        try:
            return data.decode(encoding)
        except UnicodeDecodeError:
            continue
    return data.decode("utf-8", errors="replace")


def _split_plain_text(text: str, fallback_title: str) -> list[Section]:
    text = _clean_text(text)
    if not text:
        return []

    heading_pattern = re.compile(
        r"(?m)^(?:#{1,6}\s+.+|={3,}\s*.+?\s*={3,}|"
        r"第[一二三四五六七八九十百零〇0-9]+[章节篇部卷]\s*.*|"
        r"(?:chapter|part|section)\s+\d+.*)$",
        re.IGNORECASE,
    )
    matches = list(heading_pattern.finditer(text))
    if not matches:
        blocks = [block.strip() for block in re.split(r"\n{2,}", text) if block.strip()]
        if len(blocks) <= 6:
            return [Section(fallback_title, text, "全文")]
        sections: list[Section] = []
        batch_size = max(4, min(12, len(blocks) // 8 or 4))
        for index in range(0, len(blocks), batch_size):
            group = blocks[index : index + batch_size]
            sections.append(
                Section(
                    f"段落 {index // batch_size + 1}",
                    "\n\n".join(group),
                    f"段落 {index + 1}–{index + len(group)}",
                )
            )
        return sections

    sections = []
    prefix = text[: matches[0].start()].strip()
    if prefix:
        sections.append(Section("导言", prefix, "开头"))
    for index, match in enumerate(matches):
        start = match.end()
        end = matches[index + 1].start() if index + 1 < len(matches) else len(text)
        heading = re.sub(r"^#{1,6}\s+", "", match.group(0)).strip()
        heading = re.sub(r"^={3,}\s*|\s*={3,}$", "", heading).strip()
        body = text[start:end].strip()
        if body:
            sections.append(Section(heading, body, heading))
    return sections


def _infer_plain_title(text: str, fallback: str) -> str:
    markdown = re.search(r"(?m)^#\s+(.+)$", text)
    if markdown:
        return markdown.group(1).strip()[:120]
    framed = re.search(r"(?m)^={3,}\s*(.+?)\s*={3,}\s*$", text)
    if framed:
        candidate = re.split(r"\s*/\s*|\s*\[", framed.group(1).strip(), maxsplit=1)[0]
        if 2 <= len(candidate) <= 120:
            return candidate
    return fallback


def _extract_pdf(data: bytes, name: str) -> ExtractedDocument:
    reader = PdfReader(io.BytesIO(data))
    sections: list[Section] = []
    blank_pages = 0
    for page_number, page in enumerate(reader.pages, start=1):
        text = _clean_text(page.extract_text() or "")
        if not text:
            blank_pages += 1
            continue
        first_line = next((line.strip() for line in text.splitlines() if line.strip()), "")
        title = first_line[:72] if 2 <= len(first_line) <= 72 else f"第 {page_number} 页"
        sections.append(Section(title, text, f"第 {page_number} 页"))
    warnings = []
    if blank_pages:
        warnings.append(f"{blank_pages} 页没有提取到文字；若为扫描件，请先进行 OCR。")
    if len("".join(section.text for section in sections)) < 300:
        warnings.append("提取到的文字很少，这份 PDF 可能是扫描版或包含特殊字体。")
    return ExtractedDocument(_title_from_name(name), name, "PDF", sections, warnings)


def _extract_docx(data: bytes, name: str) -> ExtractedDocument:
    doc = DocxDocument(io.BytesIO(data))
    title = _title_from_name(name)
    sections: list[Section] = []
    current_title = title
    current: list[str] = []

    def flush() -> None:
        nonlocal current
        text = _clean_text("\n".join(current))
        if text:
            sections.append(Section(current_title, text, current_title))
        current = []

    for paragraph in doc.paragraphs:
        text = paragraph.text.strip()
        if not text:
            continue
        style = (paragraph.style.name or "").lower()
        if style.startswith("heading") or style.startswith("标题"):
            flush()
            current_title = text
            if title == _title_from_name(name):
                title = text
        else:
            current.append(text)
    flush()
    return ExtractedDocument(title, name, "Word", sections)


def _extract_epub(data: bytes, name: str) -> ExtractedDocument:
    book = epub.read_epub(io.BytesIO(data))
    metadata_titles = book.get_metadata("DC", "title")
    title = metadata_titles[0][0] if metadata_titles else _title_from_name(name)
    sections: list[Section] = []
    for index, item in enumerate(book.get_items_of_type(ITEM_DOCUMENT), start=1):
        soup = BeautifulSoup(item.get_content(), "html.parser")
        for tag in soup(["script", "style", "nav"]):
            tag.decompose()
        heading = soup.find(["h1", "h2", "h3"])
        section_title = heading.get_text(" ", strip=True) if heading else item.get_name()
        text = _clean_text(soup.get_text("\n", strip=True))
        if len(text) >= 20:
            sections.append(Section(section_title[:100], text, f"EPUB 章节 {index}"))
    return ExtractedDocument(str(title), name, "EPUB", sections)


def _extract_html(data: bytes, name: str, source_type: str = "HTML") -> ExtractedDocument:
    soup = BeautifulSoup(_read_text_bytes(data), "html.parser")
    for tag in soup(["script", "style", "noscript", "svg", "form", "nav", "footer"]):
        tag.decompose()
    title = (
        (soup.title.get_text(" ", strip=True) if soup.title else "")
        or (soup.find("h1").get_text(" ", strip=True) if soup.find("h1") else "")
        or _title_from_name(name)
    )
    article = soup.find("article") or soup.find("main") or soup.body or soup
    sections: list[Section] = []
    headings = article.find_all(["h1", "h2", "h3"])
    if headings:
        for index, heading in enumerate(headings):
            bits: list[str] = []
            for sibling in heading.next_siblings:
                if getattr(sibling, "name", None) in {"h1", "h2", "h3"}:
                    break
                if hasattr(sibling, "get_text"):
                    value = sibling.get_text(" ", strip=True)
                else:
                    value = str(sibling).strip()
                if value:
                    bits.append(value)
            text = _clean_text("\n".join(bits))
            if text:
                heading_text = heading.get_text(" ", strip=True)[:100]
                sections.append(Section(heading_text, text, heading_text))
    if not sections:
        text = _clean_text(article.get_text("\n", strip=True))
        sections = _split_plain_text(text, title)
    return ExtractedDocument(title, name, source_type, sections)


def extract_bytes(data: bytes, filename: str) -> ExtractedDocument:
    extension = Path(filename).suffix.lower()
    if extension not in SUPPORTED_EXTENSIONS:
        supported = "、".join(sorted(SUPPORTED_EXTENSIONS))
        raise ValueError(f"暂不支持 {extension or '无扩展名'} 文件。可用格式：{supported}")
    if extension == ".pdf":
        document = _extract_pdf(data, filename)
    elif extension == ".docx":
        document = _extract_docx(data, filename)
    elif extension == ".epub":
        document = _extract_epub(data, filename)
    elif extension in {".html", ".htm"}:
        document = _extract_html(data, filename)
    else:
        text = _read_text_bytes(data)
        title = _infer_plain_title(text, _title_from_name(filename))
        document = ExtractedDocument(
            title=title,
            source_name=filename,
            source_type="Markdown" if extension == ".md" else "纯文本",
            sections=_split_plain_text(text, title),
        )
    if not document.sections or len(document.text) < 80:
        raise ValueError("没有提取到足够的正文内容。若是扫描 PDF，请先进行 OCR。")
    return document


def _ensure_public_url(url: str) -> None:
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise ValueError("请输入完整的 http:// 或 https:// 地址。")
    try:
        addresses = {info[4][0] for info in socket.getaddrinfo(parsed.hostname, parsed.port or 443)}
    except socket.gaierror as exc:
        raise ValueError("无法解析这个网址的域名。") from exc
    for address in addresses:
        ip = __import__("ipaddress").ip_address(address)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            raise ValueError("为了安全，网址导入不访问本机或内网地址。")


async def extract_url(url: str) -> ExtractedDocument:
    _ensure_public_url(url)
    headers = {"User-Agent": "MaterialLearningStudio/1.0 (+local learning tool)"}
    async with httpx.AsyncClient(follow_redirects=True, timeout=20, headers=headers) as client:
        response = await client.get(url)
        response.raise_for_status()
        content_type = response.headers.get("content-type", "")
        if "html" not in content_type.lower():
            raise ValueError("网址导入目前只支持普通 HTML 文章页面。")
        if len(response.content) > 8 * 1024 * 1024:
            raise ValueError("网页内容超过 8 MB，暂不导入。")
    document = _extract_html(response.content, url, "网页")
    document.source_name = url
    return document
