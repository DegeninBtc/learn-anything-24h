import { lazy, Suspense, useEffect, useState } from "react";
import {
  Button,
  Card,
  Checkbox,
  Empty,
  Flex,
  Segmented,
  Skeleton,
  Space,
  Typography,
} from "antd";
import { ArrowLeftOutlined, ArrowRightOutlined } from "@ant-design/icons";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { learningData } from "../learningData.js";
import SafeHtml from "../components/SafeHtml.jsx";
import AutosaveNote from "../components/AutosaveNote.jsx";
import { useLearningStore } from "../lib/learningStore.js";
import { documentAnchor, extractMermaidBlocks, stripMermaidBlocks } from "../lib/mermaidContent.js";

const MermaidBlock = lazy(() => import("../components/MermaidBlock.jsx"));
const { Paragraph, Text } = Typography;

function documentTitle(doc) {
  const heading = String(doc.html || "").match(/<h1[^>]*>(.*?)<\/h1>/i)?.[1]
    ?.replace(/<[^>]+>/g, "")
    .trim();
  if (heading) return heading;
  return doc.path.split("/").at(-1).replace(/\.(md|csv|json)$/i, "").replaceAll("_", " ");
}

export default function ModulePage() {
  const { moduleId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const module = learningData.modules.find((item) => item.id === moduleId);
  const moduleIndex = learningData.modules.findIndex((item) => item.id === moduleId);
  const completion = useLearningStore((state) => state.completion);
  const notes = useLearningStore((state) => state.notes);
  const setCompleted = useLearningStore((state) => state.setCompleted);
  const [mode, setMode] = useState("重点摘要");
  const progressId = `module:${moduleId}`;
  const noteId = `module-note:${moduleId}`;
  const moduleDone = Boolean(completion[progressId]?.completed);
  const noteReady = String(notes[noteId]?.text || "").trim().length >= 20;

  useEffect(() => {
    setMode("重点摘要");
  }, [moduleId]);

  useEffect(() => {
    if (!location.hash.startsWith("#doc-")) return;
    setMode("全部资料");
    const timer = window.setTimeout(() => {
      document.getElementById(decodeURIComponent(location.hash.slice(1)))
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [location.hash, moduleId]);

  if (!module) return <Navigate to="/dashboard" replace />;

  const visibleDocs = mode === "全部资料"
    ? module.docs
    : module.docs.filter((doc) => doc.kind !== "table").slice(0, 3);
  const previous = learningData.modules[moduleIndex - 1];
  const next = learningData.modules[moduleIndex + 1];

  return (
    <Space orientation="vertical" size={20} className="full-width">
      <Card className="module-hero editorial-hero">
        <Flex justify="space-between" align="center" gap={16} wrap>
          <div>
            <Text className="hero-kicker">学习资料 · {String(moduleIndex + 1).padStart(2, "0")}</Text>
            <Typography.Title level={1}>{module.title}</Typography.Title>
            <Paragraph>{module.description}</Paragraph>
          </div>
          <Checkbox
            checked={moduleDone}
            disabled={!moduleDone && !noteReady}
            onChange={(event) => setCompleted(progressId, event.target.checked)}
          >
            {moduleDone ? "本模块已完成" : noteReady ? "标记本模块已完成" : "先保存至少 20 字模块笔记"}
          </Checkbox>
        </Flex>
      </Card>

      <Card
        className="glass-card"
        title="模块资料"
        extra={<Segmented value={mode} onChange={setMode} options={["重点摘要", "全部资料"]} />}
      >
        <Space orientation="vertical" size={18} className="full-width">
          {!visibleDocs.length && <Empty description="暂无模块资料" />}
          <div className="doc-grid">
            {visibleDocs.map((doc) => {
              const charts = extractMermaidBlocks(doc.html);
              const readableHtml = stripMermaidBlocks(doc.html);
              return (
                <Card
                  size="small"
                  key={doc.path}
                  id={documentAnchor(doc.path)}
                  title={<span className="doc-title">{documentTitle(doc)}</span>}
                  extra={<Text type="secondary" className="doc-source-label">资料 {moduleIndex + 1}.{module.docs.indexOf(doc) + 1}</Text>}
                >
                  <Space orientation="vertical" size={14} className="full-width">
                    {charts.map((chart, index) => (
                      <Suspense key={`${doc.path}:${index}`} fallback={<Skeleton active paragraph={{ rows: 5 }} />}>
                        <MermaidBlock chart={chart} label={`${module.title} · ${doc.path}关系图 ${index + 1}`} />
                      </Suspense>
                    ))}
                    {readableHtml && <SafeHtml html={readableHtml} className="doc-body" />}
                  </Space>
                </Card>
              );
            })}
          </div>
        </Space>
      </Card>

      <Card title="我的模块笔记" className="glass-card">
        <Space orientation="vertical" className="full-width">
          <AutosaveNote
            noteId={noteId}
            aria-label={`${module.title}模块笔记`}
            rows={6}
            placeholder="写下本模块最重要的三个发现，以及一个仍未解决的问题。"
          />
        </Space>
      </Card>

      <Flex justify="space-between" gap={12} wrap>
        <Button
          icon={<ArrowLeftOutlined />}
          disabled={!previous}
          onClick={() => previous && navigate(`/module/${previous.id}`)}
        >
          {previous ? previous.title : "已经是第一章"}
        </Button>
        <Button
          type="primary"
          icon={<ArrowRightOutlined />}
          iconPlacement="end"
          disabled={!next}
          onClick={() => next && navigate(`/module/${next.id}`)}
        >
          {next ? next.title : "已经是最后一章"}
        </Button>
      </Flex>
    </Space>
  );
}
