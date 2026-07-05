import { describe, expect, it } from "vitest";
import { learningHtmlToText, safeExternalUrl, sanitizeLearningHtml } from "./contentSecurity.js";

describe("content security", () => {
  it("removes executable markup and unsafe links", () => {
    const sanitized = sanitizeLearningHtml(
      '<p>安全内容</p><script>alert(1)</script><a href="javascript:alert(1)">坏链接</a>',
    );
    expect(sanitized).toContain("安全内容");
    expect(sanitized).not.toContain("<script");
    expect(sanitized).not.toContain("javascript:");
  });

  it("allows only HTTPS for external links", () => {
    expect(safeExternalUrl("https://example.com/a")).toBe("https://example.com/a");
    expect(safeExternalUrl("http://example.com/a")).toBeNull();
    expect(safeExternalUrl("file:///private/book.epub")).toBeNull();
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
  });

  it("does not treat protocol-relative links as local paths", () => {
    const sanitized = sanitizeLearningHtml('<a href="//evil.example/path">伪装的本地链接</a>');
    expect(sanitized).not.toContain('href=');
  });

  it("extracts searchable text from sanitized HTML", () => {
    expect(learningHtmlToText("<h1>无艺之艺</h1><p>充分练习后的自然行动。</p>"))
      .toBe("无艺之艺充分练习后的自然行动。");
  });
});
