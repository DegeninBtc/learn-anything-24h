import { Card, Tag } from "antd";
import { calculateConceptMastery, calculateSkillMastery } from "../lib/learningInsights.js";

const palette = ["#25475f", "#a3452d", "#b48a50", "#536759", "#6e3025", "#7f7669"];

function durationToHours(value) {
  const text = String(value || "");
  const number = Number.parseFloat(text);
  if (Number.isNaN(number)) return 0;
  return text.includes("分钟") ? Number((number / 60).toFixed(2)) : number;
}

function ChartFrame({ title, eyebrow, children }) {
  return (
    <Card title={title} extra={<Tag bordered={false}>{eyebrow}</Tag>} className="chart-card">
      <div className="lightweight-chart">{children}</div>
    </Card>
  );
}

function BarList({ data, labelKey, valueKey, max = 100, suffix = "" }) {
  return (
    <div className="metric-bar-list">
      {data.map((item, index) => {
        const value = Number(item[valueKey] || 0);
        const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
        return (
          <div className="metric-bar-row" key={item[labelKey]}>
            <div className="metric-bar-label">
              <span>{item[labelKey]}</span>
              <strong>{value}{suffix}</strong>
            </div>
            <div
              className="metric-bar-track"
              role="progressbar"
              aria-label={`${item[labelKey]} ${value}${suffix}`}
              aria-valuemin="0"
              aria-valuemax={max}
              aria-valuenow={value}
            >
              <span style={{ width: `${percent}%`, background: palette[index % palette.length] }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function LearningCharts({
  route,
  resources,
  completion,
  attempts,
  questions,
}) {
  const routeData = route.map((item) => ({
    label: item.stage,
    value: durationToHours(item.hours),
  }));
  const routeMax = Math.max(...routeData.map((item) => item.value), 1);
  const skillData = calculateSkillMastery({ completion, attempts, questions });
  const conceptData = calculateConceptMastery({ attempts, questions }).slice(0, 8);
  const confidenceMap = resources.reduce((acc, item) => {
    const key = `${item.confidence || "未标注"} 级`;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const confidenceData = Object.entries(confidenceMap).map(([label, value]) => ({ label, value }));
  const confidenceTotal = confidenceData.reduce((sum, item) => sum + item.value, 0) || 1;

  return (
    <div className="dashboard-grid">
      <ChartFrame title="二十四小时如何分配" eyebrow="旅程">
        <BarList data={routeData} labelKey="label" valueKey="value" max={routeMax} suffix="h" />
      </ChartFrame>

      <ChartFrame title="八维真实能力" eyebrow="掌握">
        <BarList data={skillData} labelKey="skill" valueKey="score" suffix="%" />
        {!skillData.some((item) => item.score > 0) && <p className="chart-empty-note-static">完成基线、练习或测验后生成</p>}
      </ChartFrame>

      <ChartFrame title="资料可信度构成" eyebrow="证据">
        <div className="confidence-strip" aria-label="资料可信度构成">
          {confidenceData.map((item, index) => (
            <span
              key={item.label}
              style={{
                width: `${(item.value / confidenceTotal) * 100}%`,
                background: palette[index % palette.length],
              }}
              title={`${item.label}：${item.value}`}
            />
          ))}
        </div>
        <div className="confidence-legend">
          {confidenceData.map((item, index) => (
            <div key={item.label}>
              <i style={{ background: palette[index % palette.length] }} />
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </div>
          ))}
        </div>
      </ChartFrame>

      <ChartFrame title="概念掌握矩阵" eyebrow="概念">
        <BarList data={conceptData} labelKey="concept" valueKey="score" suffix="%" />
        {!conceptData.some((item) => item.score > 0) && <p className="chart-empty-note-static">完成对应测验后生成</p>}
      </ChartFrame>
    </div>
  );
}
