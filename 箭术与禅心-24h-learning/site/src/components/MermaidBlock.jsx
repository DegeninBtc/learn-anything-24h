import { useEffect, useMemo, useRef, useState } from "react";
import { sanitizeMermaidSvg } from "../lib/contentSecurity.js";
import { parseFlowchartRelationships } from "../lib/mermaidContent.js";

let mermaidReady = false;

function hasVisibleSvgLabels(svg) {
  const labelMarkup = [
    ...String(svg || "").matchAll(/<(?:text|foreignObject)\b[^>]*>([\s\S]*?)<\/(?:text|foreignObject)>/gi),
  ].map((match) => match[1]).join(" ");
  return labelMarkup.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim().length > 0;
}

function buildFallbackGraph(relationships) {
  const labels = [...new Set(relationships.flatMap((item) => [item.from, item.to]))];
  const levelByLabel = new Map(labels.map((label) => [label, 0]));
  for (let pass = 0; pass < labels.length; pass += 1) {
    let changed = false;
    relationships.forEach(({ from, to }) => {
      const nextLevel = Math.min((levelByLabel.get(from) || 0) + 1, 5);
      if (nextLevel > (levelByLabel.get(to) || 0)) {
        levelByLabel.set(to, nextLevel);
        changed = true;
      }
    });
    if (!changed) break;
  }
  const groups = new Map();
  labels.forEach((label) => {
    const level = levelByLabel.get(label) || 0;
    groups.set(level, [...(groups.get(level) || []), label]);
  });
  const maxLevel = Math.max(...groups.keys(), 0);
  const maxRows = Math.max(...[...groups.values()].map((items) => items.length), 1);
  const width = Math.max(720, (maxLevel + 1) * 190);
  const height = Math.max(360, maxRows * 86 + 60);
  const positions = new Map();
  groups.forEach((items, level) => {
    const gap = height / (items.length + 1);
    items.forEach((label, index) => {
      positions.set(label, {
        x: 85 + (level * (width - 170)) / Math.max(maxLevel, 1),
        y: gap * (index + 1),
      });
    });
  });
  return { width, height, positions };
}

function labelLines(value) {
  if (value.length <= 8) return [value];
  const midpoint = Math.ceil(value.length / 2);
  return [value.slice(0, midpoint), value.slice(midpoint)];
}

function FlowFallback({ relationships, label }) {
  const graph = useMemo(() => buildFallbackGraph(relationships), [relationships]);
  const labels = [...graph.positions.keys()];
  return (
    <div className="mermaid-card diagram-fallback" role="img" aria-label={label}>
      <svg className="fallback-graph" viewBox={`0 0 ${graph.width} ${graph.height}`} aria-hidden="true">
        <defs>
          <marker id="fallback-arrow" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto">
            <path d="M0,0 L0,6 L8,3 z" />
          </marker>
        </defs>
        {relationships.map((relationship, index) => {
          const from = graph.positions.get(relationship.from);
          const to = graph.positions.get(relationship.to);
          if (!from || !to) return null;
          return (
            <path
              key={`${relationship.from}:${relationship.to}:${index}`}
              d={`M ${from.x + 66} ${from.y} C ${from.x + 112} ${from.y}, ${to.x - 112} ${to.y}, ${to.x - 66} ${to.y}`}
              className="fallback-edge"
              markerEnd="url(#fallback-arrow)"
            />
          );
        })}
        {labels.map((nodeLabel) => {
          const point = graph.positions.get(nodeLabel);
          const lines = labelLines(nodeLabel);
          return (
            <g key={nodeLabel} className="fallback-node">
              <rect x={point.x - 66} y={point.y - 26} width="132" height="52" rx="14" />
              <text x={point.x} y={point.y - (lines.length > 1 ? 7 : 0)} textAnchor="middle">
                {lines.map((line, index) => <tspan key={line} x={point.x} dy={index ? 16 : 0}>{line}</tspan>)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function MermaidBlock({ chart, label = "知识关系图" }) {
  const ref = useRef(null);
  const [useFallback, setUseFallback] = useState(false);
  const relationships = useMemo(() => parseFlowchartRelationships(chart), [chart]);

  useEffect(() => {
    let active = true;
    setUseFallback(false);
    async function render() {
      if (!ref.current || !chart.trim()) return;
      const { default: mermaid } = await import("mermaid");
      if (!mermaidReady) {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          flowchart: { htmlLabels: false, useMaxWidth: true },
        });
        mermaidReady = true;
      }
      const id = `mermaid-${crypto.randomUUID()}`;
      try {
        const result = await mermaid.render(id, chart);
        if (active && ref.current) {
          const safeSvg = sanitizeMermaidSvg(result.svg);
          if (hasVisibleSvgLabels(safeSvg)) {
            ref.current.innerHTML = safeSvg;
          } else {
            setUseFallback(true);
          }
        }
      } catch {
        if (active) setUseFallback(true);
      }
    }
    render();
    return () => {
      active = false;
    };
  }, [chart]);

  if (useFallback && relationships.length) {
    return <FlowFallback relationships={relationships} label={label} />;
  }

  return <div className="mermaid-card" ref={ref} role="img" aria-label={label} />;
}
