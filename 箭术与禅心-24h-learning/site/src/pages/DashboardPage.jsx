import { lazy, Suspense, useMemo } from "react";
import { Button, Card, Flex, Progress, Skeleton, Space, Statistic, Tag, Typography } from "antd";
import {
  ArrowRightOutlined,
  BookOutlined,
  BulbOutlined,
  FileDoneOutlined,
  FireOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { learningData } from "../learningData.js";
import {
  isLearningStageComplete,
  learningSessions,
} from "../learningPlan.js";
import DataActions from "../components/DataActions.jsx";
import { useLearningStore } from "../lib/learningStore.js";
import { calculateSkillMastery, getNextLearningAction } from "../lib/learningInsights.js";
import { countDueReviews } from "../lib/progress.js";

const LearningCharts = lazy(() => import("../components/LearningCharts.jsx"));
const { Title, Paragraph, Text } = Typography;

export default function DashboardPage() {
  const navigate = useNavigate();
  const completion = useLearningStore((state) => state.completion);
  const notes = useLearningStore((state) => state.notes);
  const attempts = useLearningStore((state) => state.attempts);
  const reviewCards = useLearningStore((state) => state.reviewCards);
  const questions = learningData.databases.questions || [];
  const exercises = learningData.databases.exercises || [];
  const resources = learningData.databases.resources || [];
  const dueQuestionReviews = countDueReviews(reviewCards, new Date(), "question:");
  const dueFlashcardReviews = countDueReviews(reviewCards, new Date(), "flashcard:");
  const stageCompleted = learningData.route.filter((_, index) => (
    isLearningStageComplete(index, completion)
  )).length;
  const noteCount = Object.values(notes).filter((note) => note.text.trim()).length;
  const skillData = useMemo(
    () => calculateSkillMastery({ completion, attempts, questions }),
    [attempts, completion, questions],
  );
  const masteryAverage = Math.round(skillData.reduce((sum, item) => sum + item.score, 0) / skillData.length);
  const nextAction = getNextLearningAction({
    completion,
    attempts,
    dueQuestionReviews,
    dueFlashcardReviews,
    exercises,
    modules: learningData.modules,
    questions,
    sessions: learningSessions,
  });

  const quickEntries = [
    { title: "24 小时旅程", description: `${stageCompleted}/6 阶段完成`, icon: <BookOutlined />, path: "/journey" },
    { title: "概念图谱", description: "10 个核心概念", icon: <BulbOutlined />, path: "/concepts" },
    { title: "掌握度考试", description: completion["assessment:mastery"]?.completed ? "已通过" : "等待闭卷验证", icon: <FireOutlined />, path: "/mastery" },
    { title: "成果工作台", description: completion["artifact:one-page"]?.completed ? "一页作品已完成" : "开始组织最终作品", icon: <FileDoneOutlined />, path: "/output" },
  ];

  return (
    <Space orientation="vertical" size={22} className="full-width">
      <div className="dashboard-hero-grid">
        <Card className="zen-hero">
          <div className="zen-hero-copy">
            <Text className="hero-kicker">把“看过”变成“会讲、会用”</Text>
            <Title level={1}>箭术<br />与禅心</Title>
            <Paragraph>保留靶心，但不被靶心控制。今天只完成一个动作，并留下可以检查的证据。</Paragraph>
            <Flex gap={10} wrap>
              <Button type="primary" size="large" onClick={() => navigate(nextAction.path)}>
                {nextAction.label}
              </Button>
              <Button size="large" onClick={() => navigate("/journey")}>查看学习旅程</Button>
            </Flex>
          </div>
          <div className="hero-target" aria-hidden="true">
            <i /><i /><i /><i />
            <span className="hero-arrow" />
          </div>
        </Card>

        <Card className="today-card">
          <Flex justify="space-between" align="start" gap={12}>
            <div>
              <Text className="hero-kicker">{nextAction.eyebrow}</Text>
              <Title level={2}>{nextAction.title}</Title>
            </div>
            <Tag bordered={false}>今日一事</Tag>
          </Flex>
          <Paragraph>{nextAction.description}</Paragraph>
          <Button type="primary" block size="large" icon={<ArrowRightOutlined />} iconPlacement="end" onClick={() => navigate(nextAction.path)}>
            {nextAction.label}
          </Button>
          <div className="today-stats">
            <Statistic title="能力掌握" value={masteryAverage} suffix="%" />
            <Statistic title="待复习" value={dueQuestionReviews + dueFlashcardReviews} suffix="项" />
            <Statistic title="学习笔记" value={noteCount} suffix="条" />
          </div>
          <Progress percent={masteryAverage} showInfo={false} strokeColor="#a3452d" />
        </Card>
      </div>

      <Card className="control-deck" title="学习控制台" extra={<DataActions />}>
        <div className="quick-entry-grid">
          {quickEntries.map((entry) => (
            <button key={entry.path} type="button" className="quick-entry" onClick={() => navigate(entry.path)}>
              <span>{entry.icon}</span>
              <strong>{entry.title}</strong>
              <small>{entry.description}</small>
              <ArrowRightOutlined />
            </button>
          ))}
        </div>
      </Card>

      <Suspense fallback={<div className="dashboard-grid"><Card><Skeleton active /></Card><Card><Skeleton active /></Card></div>}>
        <LearningCharts
          route={learningData.route}
          resources={resources}
          completion={completion}
          attempts={attempts}
          questions={questions}
        />
      </Suspense>
    </Space>
  );
}
