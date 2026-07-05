import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Divider,
  Flex,
  Input,
  Segmented,
  Space,
  Tag,
  Typography,
  message,
} from "antd";
import { CheckCircleOutlined, FilePdfOutlined, SaveOutlined, SyncOutlined } from "@ant-design/icons";
import { learningData } from "../learningData.js";
import { useLearningStore } from "../lib/learningStore.js";
import { evaluateArtifact } from "../lib/completionRules.js";

const { Title, Paragraph, Text } = Typography;
const { TextArea } = Input;
const NOTE_ID = "artifact:one-page:v1";

const blankArtifact = {
  title: "《箭术与禅心》：最难的不是命中",
  thesis: "",
  surface: "",
  middle: "",
  deep: "",
  story: "",
  concepts: [],
  application: "",
  speech: "",
  closing: "",
  sources: [],
};

function parseArtifact(value) {
  try {
    return { ...blankArtifact, ...JSON.parse(value || "") };
  } catch {
    return blankArtifact;
  }
}

export default function OutputPage() {
  const notes = useLearningStore((state) => state.notes);
  const hydrated = useLearningStore((state) => state.hydrated);
  const saveNote = useLearningStore((state) => state.saveNote);
  const setCompleted = useLearningStore((state) => state.setCompleted);
  const [artifact, setArtifact] = useState(blankArtifact);
  const [saveStatus, setSaveStatus] = useState("saved");
  const [mobileView, setMobileView] = useState("edit");
  const loadedRef = useRef(false);
  const artifactRef = useRef(artifact);
  const lastSavedRef = useRef("");
  const concepts = learningData.databases.concepts || [];
  const resources = learningData.databases.resources || [];
  const evaluation = useMemo(() => evaluateArtifact(artifact), [artifact]);

  artifactRef.current = artifact;

  const persistArtifact = useCallback(async (snapshot) => {
    const result = evaluateArtifact(snapshot);
    const serialized = JSON.stringify(snapshot);
    await saveNote(NOTE_ID, serialized);
    await Promise.all([
      setCompleted("artifact:one-page", result.complete),
      setCompleted("artifact:citation-check", snapshot.sources.length >= 2),
    ]);
    lastSavedRef.current = serialized;
    return result;
  }, [saveNote, setCompleted]);

  const update = (key, value) => setArtifact((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    if (!hydrated || loadedRef.current) return;
    const initial = parseArtifact(notes[NOTE_ID]?.text);
    setArtifact(initial);
    artifactRef.current = initial;
    lastSavedRef.current = JSON.stringify(initial);
    loadedRef.current = true;
    setSaveStatus("saved");
  }, [hydrated, notes]);

  useEffect(() => {
    if (!loadedRef.current) return undefined;
    const serialized = JSON.stringify(artifact);
    if (serialized === lastSavedRef.current) {
      setSaveStatus("saved");
      return undefined;
    }
    setSaveStatus("pending");
    const timer = window.setTimeout(async () => {
      setSaveStatus("saving");
      try {
        await persistArtifact(artifact);
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    }, 700);
    return () => window.clearTimeout(timer);
  }, [artifact, persistArtifact]);

  useEffect(() => () => {
    if (!loadedRef.current) return;
    const snapshot = artifactRef.current;
    if (JSON.stringify(snapshot) !== lastSavedRef.current) {
      persistArtifact(snapshot).catch(() => {});
    }
  }, [persistArtifact]);

  const save = async () => {
    setSaveStatus("saving");
    try {
      const result = await persistArtifact(artifact);
      setSaveStatus("saved");
      message.success(result.complete ? "成果已保存并通过完成标准" : "草稿已保存");
    } catch {
      setSaveStatus("error");
      message.error("成果保存失败，请稍后重试");
    } finally {
      artifactRef.current = artifact;
    }
  };

  return (
    <Space orientation="vertical" size={22} className="full-width output-page">
      <Card className="output-hero editorial-hero">
        <div className="hero-kicker">最终作品 · 一页说清</div>
        <Title level={1}>把理解压缩成可以讲给别人听的作品</Title>
        <Paragraph>左侧编辑，右侧实时预览。不是追求“像禅”，而是让每一句都能回到故事、动作与现实。</Paragraph>
        <div className="output-readiness">
          <span style={{ width: `${evaluation.percent}%` }} />
          <Text strong>完成度 {evaluation.percent}%</Text>
        </div>
      </Card>

      <Segmented
        className="output-view-toggle"
        value={mobileView}
        options={[
          { label: "编辑", value: "edit" },
          { label: "预览", value: "preview" },
        ]}
        onChange={setMobileView}
      />

      <div className="output-workbench" data-mobile-view={mobileView}>
        <Card title="编辑工作台" className="output-editor">
          <Space orientation="vertical" size={18} className="full-width">
            <Alert
              type={evaluation.complete ? "success" : "info"}
              showIcon
              message={evaluation.complete
                ? "所有完成标准均已满足"
                : `还需补充：${evaluation.missing.join("、")}`}
            />
            <label><span>标题</span><Input value={artifact.title} onChange={(event) => update("title", event.target.value)} /></label>
            <label><span>一句话主旨（至少 12 字）</span><TextArea rows={3} maxLength={120} showCount value={artifact.thesis} onChange={(event) => update("thesis", event.target.value)} /></label>
            <div className="structure-inputs">
              <label><span>表层故事（至少 20 字）</span><TextArea rows={3} maxLength={500} showCount value={artifact.surface} onChange={(event) => update("surface", event.target.value)} /></label>
              <label><span>中层训练（至少 20 字）</span><TextArea rows={3} maxLength={500} showCount value={artifact.middle} onChange={(event) => update("middle", event.target.value)} /></label>
              <label><span>深层主题（至少 20 字）</span><TextArea rows={3} maxLength={500} showCount value={artifact.deep} onChange={(event) => update("deep", event.target.value)} /></label>
            </div>
            <label><span>作者故事线（至少 80 字）</span><TextArea rows={5} maxLength={1500} showCount value={artifact.story} onChange={(event) => update("story", event.target.value)} /></label>
            <fieldset>
              <legend>选择要讲的核心概念</legend>
              <Checkbox.Group
                value={artifact.concepts}
                options={concepts.map((item) => ({ label: item.concept, value: item.concept }))}
                onChange={(value) => update("concepts", value.slice(0, 5))}
              />
              <Text type="secondary">完成标准为 5 个；每个都应能用自己的话解释并举例。</Text>
            </fieldset>
            <label><span>现实迁移（至少 60 字）</span><TextArea rows={4} maxLength={800} showCount value={artifact.application} onChange={(event) => update("application", event.target.value)} /></label>
            <label><span>3 分钟讲稿（至少 300 字）</span><TextArea rows={8} maxLength={1800} showCount value={artifact.speech} onChange={(event) => update("speech", event.target.value)} /></label>
            <label><span>收束句（至少 12 字）</span><Input maxLength={120} showCount value={artifact.closing} onChange={(event) => update("closing", event.target.value)} /></label>
            <fieldset>
              <legend>资料依据</legend>
              <Checkbox.Group
                value={artifact.sources}
                options={resources.map((item) => ({ label: item.resource_title, value: item.resource_title }))}
                onChange={(value) => update("sources", value)}
              />
              <Text type="secondary">至少选择 2 项，才能点亮“证据引用”能力。</Text>
            </fieldset>
            <Flex justify="space-between" align="center" gap={10} wrap>
              <Text type={saveStatus === "error" ? "danger" : "secondary"}>
                {saveStatus === "saved" && <><CheckCircleOutlined /> 已自动保存</>}
                {saveStatus === "pending" && <><SyncOutlined /> 等待自动保存</>}
                {saveStatus === "saving" && <><SyncOutlined spin /> 正在自动保存</>}
                {saveStatus === "error" && <>自动保存失败，请手动重试</>}
              </Text>
              <Space wrap>
              <Button icon={<FilePdfOutlined />} onClick={() => window.print()}>打印 / 保存 PDF</Button>
              <Button
                type="primary"
                icon={<SaveOutlined />}
                loading={saveStatus === "saving"}
                onClick={save}
              >
                立即保存
              </Button>
              </Space>
            </Flex>
          </Space>
        </Card>

        <article className="one-page-preview" aria-label="一页分享稿预览">
          <header>
            <span>ARCHERY × ZEN · ONE PAGE</span>
            <h1>{artifact.title || "为你的作品命名"}</h1>
            <p>{artifact.thesis || "用一句话说清这本书表面讲什么、实际讲什么、与你有什么关系。"}</p>
          </header>

          <section className="preview-structure">
            {[
              ["表", artifact.surface || "作者学习日本弓道的经历"],
              ["练", artifact.middle || "动作如何训练人的状态"],
              ["道", artifact.deep || "从控制走向自然发生"],
            ].map(([key, value]) => <div key={key}><i>{key}</i><p>{value}</p></div>)}
          </section>

          <section>
            <h2>一条故事线</h2>
            <p>{artifact.story || "求知、练习、受挫、等待、纠偏，最后理解靶心是镜子而不是终点。"}</p>
          </section>

          <section>
            <h2>关键概念</h2>
            <div className="preview-tags">
              {(artifact.concepts.length ? artifact.concepts : ["技艺即修行", "无艺之艺", "不放箭的放箭"]).map((concept) => <Tag key={concept}>{concept}</Tag>)}
            </div>
          </section>

          <section className="preview-application">
            <h2>把箭靶带回现实</h2>
            <p>{artifact.application || "保留目标，但不要被目标控制；练习真正需要被训练的能力。"}</p>
          </section>

          <Divider />
          <blockquote>{artifact.closing || "最难的不是命中目标，而是不让“我一定要命中”的执着毁掉动作本身。"}</blockquote>
          <footer>{artifact.sources.length ? `依据：${artifact.sources.join(" · ")}` : "请补充资料依据"}</footer>
        </article>
      </div>
    </Space>
  );
}
