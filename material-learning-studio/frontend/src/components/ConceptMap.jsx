import { useMemo } from "react";

export default function ConceptMap({ title, concepts }) {
  const nodes = useMemo(() => {
    const items = concepts.slice(0, 8);
    return items.map((concept, index) => {
      const angle = (Math.PI * 2 * index) / items.length - Math.PI / 2;
      return {
        ...concept,
        x: 300 + Math.cos(angle) * 205,
        y: 220 + Math.sin(angle) * 150,
      };
    });
  }, [concepts]);

  if (!nodes.length) return null;
  return (
    <div className="concept-map">
      <svg viewBox="0 0 600 440" role="img" aria-label={`${title}概念关系图`}>
        <defs>
          <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="6" stdDeviation="7" floodOpacity=".12" />
          </filter>
        </defs>
        {nodes.map((node) => (
          <line key={`line-${node.name}`} x1="300" y1="220" x2={node.x} y2={node.y} />
        ))}
        <g className="map-center" filter="url(#shadow)">
          <circle cx="300" cy="220" r="72" />
          <text x="300" y="215">{title.slice(0, 10)}</text>
          {title.length > 10 && <text x="300" y="239">{title.slice(10, 20)}</text>}
        </g>
        {nodes.map((node, index) => (
          <g className={`map-node n-${index % 4}`} key={node.name} filter="url(#shadow)">
            <circle cx={node.x} cy={node.y} r="51" />
            <text x={node.x} y={node.y + 5}>{node.name.slice(0, 8)}</text>
          </g>
        ))}
      </svg>
      <p>中心是材料主轴，外圈是高频概念。点击下方概念卡查看原文语境。</p>
    </div>
  );
}

