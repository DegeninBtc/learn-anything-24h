import { useMemo, useState } from "react";
import { Button, Card, Flex, Space, Tag, Typography } from "antd";
import { ArrowRightOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { learningData } from "../learningData.js";

const { Title, Paragraph, Text } = Typography;

function splitLabel(value) {
  if (value.length <= 5) return [value];
  const midpoint = Math.ceil(value.length / 2);
  return [value.slice(0, midpoint), value.slice(midpoint)];
}

export default function ConceptMapPage() {
  const navigate = useNavigate();
  const concepts = learningData.databases.concepts || [];
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = concepts[selectedIndex];
  const nodes = useMemo(() => concepts.map((concept, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / concepts.length;
    return {
      ...concept,
      x: 380 + Math.cos(angle) * (index % 2 ? 242 : 210),
      y: 280 + Math.sin(angle) * (index % 2 ? 205 : 174),
    };
  }), [concepts]);
  const links = useMemo(() => {
    const pairs = [];
    nodes.forEach((node, from) => {
      nodes.forEach((target, to) => {
        if (from < to && String(node.related_concepts || "").includes(target.concept)) {
          pairs.push({ from, to });
        }
      });
    });
    return pairs;
  }, [nodes]);

  return (
    <Space orientation="vertical" size={22} className="full-width">
      <Card className="concept-hero editorial-hero">
        <div className="hero-kicker">知识图谱 · 从关系开始理解</div>
        <Title level={1}>每个概念都不是一座孤岛</Title>
        <Paragraph>选择节点查看定义、误读与练习。中心不是“禅”，而是动作从充分训练中自然发生。</Paragraph>
      </Card>

      <div className="concept-workspace">
        <Card className="concept-map-card">
          <svg viewBox="0 0 760 560" role="img" aria-label="箭术与禅心核心概念关系图">
            <defs>
              <radialGradient id="targetWash">
                <stop offset="0" stopColor="#a3452d" stopOpacity=".18" />
                <stop offset="1" stopColor="#a3452d" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="380" cy="280" r="132" fill="url(#targetWash)" />
            {[118, 86, 54].map((radius) => <circle key={radius} cx="380" cy="280" r={radius} className="map-ring" />)}
            {nodes.map((node, index) => (
              <line key={`center-${node.concept}`} x1="380" y1="280" x2={node.x} y2={node.y} className="map-link map-link-muted" />
            ))}
            {links.map((link) => (
              <line
                key={`${link.from}-${link.to}`}
                x1={nodes[link.from].x}
                y1={nodes[link.from].y}
                x2={nodes[link.to].x}
                y2={nodes[link.to].y}
                className="map-link"
              />
            ))}
            <g className="map-center">
              <circle cx="380" cy="280" r="44" />
              <text x="380" y="274" textAnchor="middle">自然</text>
              <text x="380" y="294" textAnchor="middle">发生</text>
            </g>
            {nodes.map((node, index) => {
              const label = splitLabel(node.concept);
              return (
                <g
                  key={node.concept}
                  className={`map-node ${index === selectedIndex ? "is-selected" : ""}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`查看${node.concept}`}
                  onClick={() => setSelectedIndex(index)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") setSelectedIndex(index);
                  }}
                >
                  <circle cx={node.x} cy={node.y} r="43" />
                  <text x={node.x} y={node.y - (label.length > 1 ? 7 : 0)} textAnchor="middle">
                    {label.map((line, lineIndex) => (
                      <tspan key={line} x={node.x} dy={lineIndex ? 17 : 0}>{line}</tspan>
                    ))}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="concept-mobile-list">
            {concepts.map((concept, index) => (
              <Button key={concept.concept} type={index === selectedIndex ? "primary" : "default"} onClick={() => setSelectedIndex(index)}>
                {concept.concept}
              </Button>
            ))}
          </div>
        </Card>

        <aside className="concept-inspector">
          <Text className="stage-index">概念 {String(selectedIndex + 1).padStart(2, "0")}</Text>
          <Title level={2}>{selected.concept}</Title>
          <Paragraph className="concept-definition">{selected.plain_language_explanation}</Paragraph>
          <div className="inspector-block">
            <span>为什么重要</span>
            <p>{selected.why_it_matters}</p>
          </div>
          <div className="inspector-block warning">
            <span>容易误读</span>
            <p>{selected.common_misunderstanding}</p>
          </div>
          <div className="inspector-block">
            <span>现实例子</span>
            <p>{selected.example}</p>
          </div>
          <Flex gap={8} wrap>
            {String(selected.related_concepts || "").split(/[,，]\s*/).filter(Boolean).map((item) => <Tag key={item}>{item}</Tag>)}
          </Flex>
          <Button type="primary" block icon={<ArrowRightOutlined />} iconPlacement="end" onClick={() => navigate(`/search?q=${encodeURIComponent(selected.concept)}`)}>
            查找全部相关资料
          </Button>
        </aside>
      </div>
    </Space>
  );
}
