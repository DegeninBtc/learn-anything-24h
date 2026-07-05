import { useEffect } from "react";
import { Button, Card, Checkbox, Flex, Space, Tag, Typography } from "antd";
import { ArrowRightOutlined } from "@ant-design/icons";
import { useNavigate, useSearchParams } from "react-router-dom";
import { learningData } from "../learningData.js";
import AutosaveNote from "../components/AutosaveNote.jsx";
import { useLearningStore } from "../lib/learningStore.js";

const { Title, Paragraph, Text } = Typography;

export default function PracticePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const exercises = learningData.databases.exercises || [];
  const completion = useLearningStore((state) => state.completion);
  const notes = useLearningStore((state) => state.notes);
  const setCompleted = useLearningStore((state) => state.setCompleted);
  const requestedExercise = searchParams.get("exercise") || "";

  useEffect(() => {
    if (!requestedExercise) return undefined;
    const index = exercises.findIndex((exercise) => exercise.exercise_name === requestedExercise);
    if (index < 0) return undefined;
    const timer = window.setTimeout(() => {
      document.getElementById(`exercise-${index + 1}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [exercises, requestedExercise]);

  return (
    <Space orientation="vertical" size={22} className="full-width">
      <Card className="practice-hero editorial-hero">
        <div className="hero-kicker">刻意练习 · 留下证据</div>
        <Title level={1}>不要只摘金句，做出能被检查的作品</Title>
        <Paragraph>每个练习都给出完成标准、常见错误和反馈方式。一次只做一项，完成后再进入变体。</Paragraph>
      </Card>

      <div className="practice-grid">
        {exercises.map((exercise, index) => {
          const id = `exercise:${exercise.exercise_name}`;
          const done = Boolean(completion[id]?.completed);
          const evidenceReady = String(notes[id]?.text || "").trim().length >= 20;
          const recommended = requestedExercise === exercise.exercise_name;
          return (
            <Card
              id={`exercise-${index + 1}`}
              key={exercise.exercise_name}
              className={`practice-card ${done ? "is-complete" : ""} ${recommended ? "is-recommended" : ""}`}
            >
              <Flex justify="space-between" align="start" gap={12}>
                <div>
                  <Text className="stage-index">练习 {String(index + 1).padStart(2, "0")}</Text>
                  <Title level={3}>{exercise.exercise_name}</Title>
                </div>
                <Space wrap>
                  {recommended && <Tag color="volcano">今日推荐</Tag>}
                  <Tag>{exercise.time_needed}</Tag>
                </Space>
              </Flex>
              <Paragraph>{exercise.instructions}</Paragraph>
              <div className="practice-specs">
                <div><span>训练能力</span><strong>{exercise.target_skill}</strong></div>
                <div><span>交付物</span><strong>{exercise.expected_output}</strong></div>
                <div><span>完成标准</span><strong>{exercise.success_criteria}</strong></div>
                <div><span>警惕</span><strong>{exercise.common_mistakes}</strong></div>
              </div>
              <AutosaveNote
                noteId={`exercise:${exercise.exercise_name}`}
                ariaLabel={`${exercise.exercise_name}学习笔记`}
                rows={5}
                placeholder="先写答案，再记录卡点与下一次修订……"
              />
              <Flex justify="space-between" align="center" gap={12} wrap>
                <Checkbox
                  checked={done}
                  disabled={!done && !evidenceReady}
                  onChange={(event) => setCompleted(id, event.target.checked)}
                >
                  {done ? "练习已完成" : evidenceReady ? "完成并留下证据" : "先保存至少 20 字练习证据"}
                </Checkbox>
                {exercise.exercise_name === "一页分享稿" && (
                  <Button type="primary" icon={<ArrowRightOutlined />} onClick={() => navigate("/output")}>
                    打开成果工作台
                  </Button>
                )}
              </Flex>
            </Card>
          );
        })}
      </div>
    </Space>
  );
}
