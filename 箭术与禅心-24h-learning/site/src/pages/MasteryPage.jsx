import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Button, Card, Flex, Input, InputNumber, Progress, Space, Tag, Typography, message } from "antd";
import { CheckCircleOutlined, SaveOutlined } from "@ant-design/icons";
import { useLearningStore } from "../lib/learningStore.js";
import { evaluateMastery } from "../lib/completionRules.js";

const { Title, Paragraph, Text } = Typography;
const { TextArea } = Input;
const NOTE_ID = "assessment:human-skill-tree";

const sections = [
  {
    id: "A",
    title: "主旨闭卷回忆",
    max: 20,
    prompt: "用不超过 60 字说明：这本书表面讲什么、实际讲什么。再回答：为什么作者不能只靠哲学和文字理解禅？",
  },
  {
    id: "B",
    title: "概念解释",
    max: 25,
    prompt: "选择五个核心概念，用“定义 + 书中动作 + 现实例子 + 常见误解”的格式解释。",
  },
  {
    id: "C",
    title: "故事因果链",
    max: 15,
    prompt: "不用章节标题，讲出“困惑 → 弓道 → 基础动作 → 等待 → 放箭困难 → 师父纠偏 → 理解大道”的因果链。",
  },
  {
    id: "D",
    title: "反误读答辩",
    max: 20,
    prompt: "逐一回应：放下控制是不是不努力？靶心不是目的是不是结果不重要？无艺之艺是不是不要技术？",
  },
  {
    id: "E",
    title: "现实迁移",
    max: 10,
    prompt: "选择一个真实任务，写出表面靶心、真正训练的能力、过度控制表现，以及下一次具体练习。",
  },
  {
    id: "F",
    title: "三分钟表达",
    max: 10,
    prompt: "闭卷写一份 3 分钟讲述大纲：开场、故事线、三个概念、现实应用和收束句。",
  },
];

const blankRecord = {
  prediction: 60,
  strongest: "",
  weakest: "",
  baseline: { thesis: "", boundary: "", transfer: "" },
  answers: Object.fromEntries(sections.map((section) => [section.id, ""])),
  scores: Object.fromEntries(sections.map((section) => [section.id, 0])),
};

function parseRecord(value) {
  try {
    const parsed = JSON.parse(value || "");
    return {
      ...blankRecord,
      ...parsed,
      baseline: { ...blankRecord.baseline, ...parsed.baseline },
      answers: { ...blankRecord.answers, ...parsed.answers },
      scores: { ...blankRecord.scores, ...parsed.scores },
    };
  } catch {
    return blankRecord;
  }
}

export default function MasteryPage() {
  const notes = useLearningStore((state) => state.notes);
  const hydrated = useLearningStore((state) => state.hydrated);
  const completion = useLearningStore((state) => state.completion);
  const saveNote = useLearningStore((state) => state.saveNote);
  const setCompleted = useLearningStore((state) => state.setCompleted);
  const [record, setRecord] = useState(blankRecord);
  const [saving, setSaving] = useState(false);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (!hydrated || loadedRef.current) return;
    if (notes[NOTE_ID]?.text) setRecord(parseRecord(notes[NOTE_ID].text));
    loadedRef.current = true;
  }, [hydrated, notes]);

  const mastery = useMemo(
    () => evaluateMastery({ answers: record.answers, scores: record.scores }),
    [record.answers, record.scores],
  );
  const { answersReady, missingSections, passed, total } = mastery;
  const baselineReady = Object.values(record.baseline).every((value) => value.trim().length >= 20);

  const persist = async ({ baseline = false, mastery = false } = {}) => {
    setSaving(true);
    try {
      await saveNote(NOTE_ID, JSON.stringify(record));
      if (baseline) await setCompleted("assessment:baseline", baselineReady);
      if (mastery) await setCompleted("assessment:mastery", passed);
      message.success(baseline ? "基线答案已保存" : "掌握度评估已保存");
    } finally {
      setSaving(false);
    }
  };

  const update = (path, value) => {
    setRecord((current) => {
      if (path.length === 1) return { ...current, [path[0]]: value };
      return { ...current, [path[0]]: { ...current[path[0]], [path[1]]: value } };
    });
  };

  return (
    <Space orientation="vertical" size={22} className="full-width">
      <Card className="mastery-hero editorial-hero">
        <div className="hero-kicker">Human Skill Tree · 闭卷验证</div>
        <Title level={1}>不是“我好像懂了”，而是拿出证据</Title>
        <Paragraph>先预测，再回答；先自己评分，再让导师追问。80 分只是起点，反误读和表达必须同时过线。</Paragraph>
        <div className="mastery-score-ring">
          <Progress type="circle" percent={total} size={116} strokeColor="#a3452d" />
          <div><Text type="secondary">当前总分</Text><strong>{total} / 100</strong></div>
        </div>
      </Card>

      <Card id="baseline" title="第一步 · 8 分钟基线测试" className="baseline-card">
        <div className="baseline-meta">
          <label>
            <span>我预测自己能得</span>
            <InputNumber min={0} max={100} value={record.prediction} onChange={(value) => update(["prediction"], value || 0)} addonAfter="分" />
          </label>
          <label>
            <span>最有把握</span>
            <Input value={record.strongest} onChange={(event) => update(["strongest"], event.target.value)} placeholder="例如：概念解释" />
          </label>
          <label>
            <span>最容易翻车</span>
            <Input value={record.weakest} onChange={(event) => update(["weakest"], event.target.value)} placeholder="例如：反误读答辩" />
          </label>
        </div>
        <div className="baseline-questions">
          <label>
            <span>1. 60 字内说清本书主旨</span>
            <TextArea rows={3} value={record.baseline.thesis} onChange={(event) => update(["baseline", "thesis"], event.target.value)} />
          </label>
          <label>
            <span>2. “放下控制”为什么不是“不努力”？</span>
            <TextArea rows={3} value={record.baseline.boundary} onChange={(event) => update(["baseline", "boundary"], event.target.value)} />
          </label>
          <label>
            <span>3. 把“靶心”迁移到你正在做的一件事</span>
            <TextArea rows={3} value={record.baseline.transfer} onChange={(event) => update(["baseline", "transfer"], event.target.value)} />
          </label>
        </div>
        <Flex justify="space-between" align="center" gap={12} wrap>
          <Text type={completion["assessment:baseline"]?.completed ? "success" : "secondary"}>
            {completion["assessment:baseline"]?.completed
              ? <><CheckCircleOutlined /> 基线已记录</>
              : "三题各写至少 20 字后保存，系统才会推荐下一阶段。"}
          </Text>
          <Button type="primary" icon={<SaveOutlined />} loading={saving} disabled={!baselineReady} onClick={() => persist({ baseline: true })}>
            保存基线
          </Button>
        </Flex>
      </Card>

      <div className="mastery-sections">
        {sections.map((section) => (
          <Card
            key={section.id}
            className="mastery-section"
            title={<span><i>{section.id}</i>{section.title}</span>}
            extra={<Tag>{section.max} 分</Tag>}
          >
            <Paragraph>{section.prompt}</Paragraph>
            <TextArea
              rows={6}
              value={record.answers[section.id]}
              onChange={(event) => update(["answers", section.id], event.target.value)}
              placeholder="闭卷作答；尽量使用自己的话，并给出动作或现实例子。"
            />
            <label className="section-score">
              <span>按评分量规自评</span>
              <InputNumber
                min={0}
                max={section.max}
                value={record.scores[section.id]}
                onChange={(value) => update(["scores", section.id], value || 0)}
                addonAfter={`/ ${section.max}`}
              />
            </label>
          </Card>
        ))}
      </div>

      <Card className={`mastery-result ${passed ? "is-passed" : ""}`}>
        <Flex justify="space-between" align="center" gap={20} wrap>
          <div>
            <div className="hero-kicker">通过标准：总分 ≥ 80，D ≥ 15，F ≥ 8</div>
            <Title level={2}>{passed ? "已经具备对外分享条件" : "继续补强最薄弱的一环"}</Title>
            <Paragraph>
              预测 {record.prediction} 分，当前自评 {total} 分，校准差 {Math.abs(total - Number(record.prediction || 0))} 分。
            </Paragraph>
          </div>
          <Button
            type="primary"
            size="large"
            icon={<SaveOutlined />}
            loading={saving}
            disabled={!answersReady}
            onClick={() => persist({ mastery: true })}
          >
            保存掌握度结果
          </Button>
        </Flex>
        {!answersReady && (
          <Alert
            type="info"
            showIcon
            message={`请先完成 A–F 六部分作答；每部分至少 20 字。待补：${missingSections.join("、")}`}
          />
        )}
        {!passed && <Alert type="warning" showIcon message="未通过不代表失败；它只是告诉你下一次练习应该落在哪里。" />}
      </Card>
    </Space>
  );
}
