import { describe, expect, it } from "vitest";
import {
  documentAnchor,
  extractMermaidBlocks,
  parseFlowchartRelationships,
  stripMermaidBlocks,
} from "./mermaidContent.js";

describe("mermaid content helpers", () => {
  const html = [
    "<h1>地图</h1>",
    '<pre><code class="language-mermaid">flowchart TD\nA[准备] --&gt; B[行动]</code></pre>',
    "<p>解释文字</p>",
    "<pre><code>flowchart LR\nC[问题] --&gt; D[纠正]</code></pre>",
  ].join("");

  it("extracts every Mermaid block and decodes arrows", () => {
    expect(extractMermaidBlocks(html)).toEqual([
      "flowchart TD\nA[准备] --> B[行动]",
      "flowchart LR\nC[问题] --> D[纠正]",
    ]);
  });

  it("removes chart source while preserving readable copy", () => {
    const result = stripMermaidBlocks(html);
    expect(result).toContain("<h1>地图</h1>");
    expect(result).toContain("<p>解释文字</p>");
    expect(result).not.toContain("flowchart");
  });

  it("creates stable document anchors", () => {
    expect(documentAnchor("04_学习地图/knowledge_map.md"))
      .toBe("doc-04_-----knowledge_map-md");
  });

  it("builds a readable fallback when sanitized SVG labels are unavailable", () => {
    expect(parseFlowchartRelationships("flowchart TD\nA[基础动作] --> B[自然发生]\nB --> C[无艺之艺]"))
      .toEqual([
        { from: "基础动作", to: "自然发生" },
        { from: "自然发生", to: "无艺之艺" },
      ]);
  });
});
