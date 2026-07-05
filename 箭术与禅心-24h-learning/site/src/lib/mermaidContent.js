const MERMAID_BLOCK_PATTERN = /<pre>(?:<code[^>]*>)?((?:flowchart|mindmap|graph)\b[\s\S]*?)(?:<\/code>)?<\/pre>/gi;

function decodeHtmlEntities(value) {
  return String(value || "")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

export function extractMermaidBlocks(html) {
  return [...String(html || "").matchAll(MERMAID_BLOCK_PATTERN)]
    .map((match) => decodeHtmlEntities(match[1]).trim())
    .filter(Boolean);
}

export function stripMermaidBlocks(html) {
  return String(html || "").replace(MERMAID_BLOCK_PATTERN, "").trim();
}

export function documentAnchor(path) {
  return `doc-${String(path || "").replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

function nodeLabel(id, bracketLabel, roundLabel, labels) {
  const label = bracketLabel || roundLabel || labels.get(id) || id;
  labels.set(id, label);
  return label;
}

export function parseFlowchartRelationships(chart) {
  const labels = new Map();
  const pendingEdges = [];
  const edgePattern = /^\s*([A-Za-z0-9_]+)(?:\[(.*?)\]|\(\((.*?)\)\))?\s*--+>\s*([A-Za-z0-9_]+)(?:\[(.*?)\]|\(\((.*?)\)\))?/;

  String(chart || "").split(/\r?\n/).forEach((line) => {
    const match = line.match(edgePattern);
    if (!match) return;
    nodeLabel(match[1], match[2], match[3], labels);
    nodeLabel(match[4], match[5], match[6], labels);
    pendingEdges.push({ from: match[1], to: match[4] });
  });

  return pendingEdges.map((edge) => ({
    from: labels.get(edge.from) || edge.from,
    to: labels.get(edge.to) || edge.to,
  }));
}
