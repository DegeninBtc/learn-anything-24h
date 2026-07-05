import DOMPurify from "dompurify";

const HTML_OPTIONS = {
  ALLOWED_TAGS: [
    "a",
    "blockquote",
    "br",
    "code",
    "em",
    "h1",
    "h2",
    "h3",
    "h4",
    "hr",
    "li",
    "ol",
    "p",
    "pre",
    "span",
    "strong",
    "table",
    "tbody",
    "td",
    "th",
    "thead",
    "tr",
    "ul",
  ],
  ALLOWED_ATTR: ["class", "href", "rel", "target", "title"],
  ALLOW_DATA_ATTR: false,
};

let hooksInstalled = false;

function installSafeLinkHook() {
  if (hooksInstalled) return;
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName !== "A") return;
    const href = node.getAttribute("href") || "";
    if (href.startsWith("#") || (href.startsWith("/") && !href.startsWith("//"))) return;
    const safeUrl = safeExternalUrl(href);
    if (!safeUrl) {
      node.removeAttribute("href");
      node.removeAttribute("target");
      return;
    }
    node.setAttribute("href", safeUrl);
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer");
  });
  hooksInstalled = true;
}

export function safeExternalUrl(value) {
  try {
    const parsed = new URL(String(value));
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function sanitizeLearningHtml(html) {
  installSafeLinkHook();
  return DOMPurify.sanitize(String(html || ""), HTML_OPTIONS);
}

export function sanitizeMermaidSvg(svg) {
  return DOMPurify.sanitize(String(svg || ""), {
    USE_PROFILES: { svg: true, svgFilters: true },
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ["script"],
    FORBID_ATTR: ["onload", "onclick", "onerror"],
  });
}

export function learningHtmlToText(html) {
  const sanitized = DOMPurify.sanitize(String(html || ""), {
    ...HTML_OPTIONS,
    RETURN_DOM: true,
  });
  return sanitized.textContent?.replace(/\s+/g, " ").trim() || "";
}
