import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Empty,
  Flex,
  Input,
  Progress,
  Segmented,
  Space,
  Statistic,
  Tag,
  Typography,
  message,
} from "antd";
import { Rating } from "ts-fsrs";
import { useSearchParams } from "react-router-dom";
import { learningData } from "../learningData.js";
import { useLearningStore } from "../lib/learningStore.js";
import { countDueReviews, filterAttemptsByPrefix, latestAttemptsByQuestion } from "../lib/progress.js";

const { Title, Paragraph, Text } = Typography;
const { TextArea } = Input;

const ratingOptions = [
  { rating: Rating.Again, label: "需要重学", color: "red" },
  { rating: Rating.Hard, label: "有点困难", color: "gold" },
  { rating: Rating.Good, label: "基本掌握", color: "blue" },
  { rating: Rating.Easy, label: "非常熟练", color: "green" },
];

function questionId(index) {
  return `question:${index}`;
}

export default function QuizPage() {
  const [searchParams] = useSearchParams();
  const questions = learningData.databases.questions || [];
  const attempts = useLearningStore((state) => state.attempts);
  const reviewCards = useLearningStore((state) => state.reviewCards);
  const rateQuestion = useLearningStore((state) => state.rateQuestion);
  const undoLatestAttempt = useLearningStore((state) => state.undoLatestAttempt);
  const [mode, setMode] = useState("全部题目");
  const requestedQuestion = Math.max(0, Number.parseInt(searchParams.get("question") || "1", 10) - 1);
  const [position, setPosition] = useState(Number.isFinite(requestedQuestion) ? requestedQuestion : 0);
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  const questionAttempts = useMemo(
    () => filterAttemptsByPrefix(attempts, "question:"),
    [attempts],
  );
  const latestAttempts = useMemo(
    () => latestAttemptsByQuestion(questionAttempts),
    [questionAttempts],
  );

  const dueQuestionIndexes = useMemo(() => questions.flatMap((_, index) => {
    const card = reviewCards[questionId(index)];
    if (!card) return [];
    const due = card.due instanceof Date ? card.due : new Date(card.due);
    return Number.isFinite(due.getTime()) && due <= new Date() ? [index] : [];
  }), [questions, reviewCards]);

  const activeIndexes = mode === "到期复习" && dueQuestionIndexes.length
    ? dueQuestionIndexes
    : questions.map((_, index) => index);
  const safePosition = Math.min(position, Math.max(0, activeIndexes.length - 1));
  const currentIndex = activeIndexes[safePosition];
  const current = questions[currentIndex];
  const currentId = questionId(currentIndex);
  const currentAttempt = latestAttempts[currentId];
  const masteredCount = Object.values(latestAttempts).filter((attempt) => attempt.rating >= Rating.Good).length;
  const dueCount = countDueReviews(reviewCards, new Date(), "question:");
  const difficultQuestions = questions.flatMap((question, index) => {
    const attempt = latestAttempts[questionId(index)];
    return attempt && attempt.rating <= Rating.Hard ? [{ ...question, index, attempt }] : [];
  });
  const recentAttempts = [...questionAttempts]
    .sort((a, b) => new Date(b.answeredAt) - new Date(a.answeredAt))
    .slice(0, 10);
  const upcomingReviews = Object.values(reviewCards)
    .filter((record) => String(record.questionId || "").startsWith("question:"))
    .filter((record) => Number.isFinite(new Date(record.due).getTime()))
    .sort((a, b) => new Date(a.due) - new Date(b.due))
    .slice(0, 8);

  useEffect(() => {
    if (searchParams.get("mode") === "review" && dueCount > 0) {
      setMode("到期复习");
      setPosition(0);
    }
  }, [dueCount, searchParams]);

  useEffect(() => {
    if (mode === "到期复习" && dueCount === 0) {
      setMode("全部题目");
      setPosition(0);
    }
  }, [dueCount, mode]);

  const move = (offset) => {
    setPosition((value) => {
      const next = Math.min(Math.max(value + offset, 0), activeIndexes.length - 1);
      return next;
    });
    setAnswer("");
    setRevealed(false);
  };

  if (!questions.length) return <Empty description="暂无测验题目" />;

  return (
    <Space orientation="vertical" size={20} className="full-width">
      <div className="quiz-summary-grid">
        <Card className="quiz-intro">
          <Text className="eyebrow">主动回忆 + FSRS 间隔复习</Text>
          <Title level={1}>先回答，再看参考答案</Title>
          <Paragraph>系统不会粗暴地按关键词判分；你看完参考答案后自评掌握程度，下一次复习时间会据此安排。</Paragraph>
          <Segmented
            value={mode}
            options={[
              "全部题目",
              { label: `到期复习 ${dueCount}`, value: "到期复习", disabled: dueCount === 0 },
            ]}
            onChange={(value) => {
              setMode(value);
              setPosition(0);
              setAnswer("");
              setRevealed(false);
            }}
          />
        </Card>
        <Card className="metrics-card">
          <div className="metric-grid">
            <Statistic title="题库" value={questions.length} suffix="题" />
            <Statistic title="已作答" value={Object.keys(latestAttempts).length} suffix="题" />
            <Statistic title="已掌握" value={masteredCount} suffix="题" />
            <Statistic title="待复习" value={dueCount} suffix="题" />
          </div>
          <Progress
            aria-label="测验掌握比例"
            percent={Math.round((masteredCount / questions.length) * 100)}
          />
        </Card>
      </div>

      <Card
        className="quiz-card"
        title={`第 ${safePosition + 1} / ${activeIndexes.length} 题`}
        extra={<Space><Tag>{current.question_type}</Tag><Tag color="blue">{current.difficulty}</Tag></Space>}
      >
        <Space orientation="vertical" size={18} className="full-width">
          <div>
            <Text type="secondary">考查：{current.what_it_tests}</Text>
            <Title level={2}>{current.question}</Title>
          </div>
          {currentAttempt && (
            <Alert
              type={currentAttempt.rating >= Rating.Good ? "success" : "warning"}
              showIcon
              message={`上次自评：${ratingOptions.find((item) => item.rating === currentAttempt.rating)?.label || "已作答"}`}
            />
          )}
          <TextArea
            aria-label="我的答案"
            rows={7}
            value={answer}
            maxLength={12000}
            showCount
            placeholder="不用追求漂亮，先凭记忆写出你的答案……"
            onChange={(event) => setAnswer(event.target.value)}
          />
          {!revealed ? (
            <Button type="primary" disabled={!answer.trim()} onClick={() => setRevealed(true)}>
              查看参考答案并自评
            </Button>
          ) : (
            <Card type="inner" title="参考答案">
              <Paragraph>{current.expected_answer}</Paragraph>
              <Text strong>继续追问：</Text>
              <Paragraph>{current.follow_up_question}</Paragraph>
              <Text type="secondary">比较你的答案后，选择最符合当前状态的一项：</Text>
              <Flex gap={10} wrap className="rating-actions">
                {ratingOptions.map((option) => (
                  <Button
                    key={option.rating}
                    loading={saving}
                    danger={option.rating === Rating.Again}
                    type={option.rating === Rating.Good ? "primary" : "default"}
                    onClick={async () => {
                      setSaving(true);
                      try {
                        const result = await rateQuestion({ questionId: currentId, answer, rating: option.rating });
                        const due = new Date(result.review.due).toLocaleString("zh-CN", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        });
                        message.success(`已记录，下次复习：${due}`);
                        move(1);
                      } finally {
                        setSaving(false);
                      }
                    }}
                  >
                    <Tag color={option.color}>{option.label}</Tag>
                  </Button>
                ))}
              </Flex>
            </Card>
          )}
          <Flex justify="space-between">
            <Button disabled={safePosition === 0} onClick={() => move(-1)}>上一题</Button>
            <Button disabled={safePosition >= activeIndexes.length - 1} onClick={() => move(1)}>下一题</Button>
          </Flex>
        </Space>
      </Card>

      <Card title={`需要加强的题目（${difficultQuestions.length}）`} className="glass-card">
        {difficultQuestions.length ? (
          <div className="record-list">
            {difficultQuestions.map((item) => (
              <article key={item.index}>
                <div><strong>{item.question}</strong><span>相关概念：{item.related_concept}</span></div>
                <div>
                  <Button
                    onClick={() => {
                      setMode("全部题目");
                      setPosition(item.index);
                      setAnswer("");
                      setRevealed(false);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    再答一次
                  </Button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <Empty description="暂时没有错题；先完成一轮测验吧" />
        )}
      </Card>

      <div className="review-grid">
        <Card title="最近答题记录" className="glass-card">
          {recentAttempts.length ? (
            <div className="record-list">
              {recentAttempts.map((attempt) => {
                const index = Number.parseInt(attempt.questionId.split(":").at(-1), 10);
                const question = questions[index];
                const isLatest = latestAttempts[attempt.questionId]?.id === attempt.id;
                return (
                  <article key={attempt.id}>
                    <div>
                      <strong>{question?.question || attempt.questionId}</strong>
                      <span>{`${new Date(attempt.answeredAt).toLocaleString("zh-CN")} · ${
                        ratingOptions.find((item) => item.rating === attempt.rating)?.label || "已作答"
                      }`}</span>
                    </div>
                    {isLatest && (
                      <Button
                        size="small"
                        onClick={async () => {
                          await undoLatestAttempt(attempt.questionId);
                          message.success("已撤销最近一次评分并重算复习时间");
                        }}
                      >
                        撤销评分
                      </Button>
                    )}
                  </article>
                );
              })}
            </div>
          ) : <Empty description="完成一道测验后，这里会保留答题历史" />}
        </Card>

        <Card title="未来复习安排" className="glass-card">
          {upcomingReviews.length ? (
            <div className="record-list">
              {upcomingReviews.map((review) => {
                const index = Number.parseInt(review.questionId.split(":").at(-1), 10);
                return (
                  <article key={review.questionId}>
                    <div>
                      <strong>{questions[index]?.question || review.questionId}</strong>
                      <span>计划复习：{new Date(review.due).toLocaleString("zh-CN")}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : <Empty description="自评后会根据掌握程度安排下一次复习" />}
        </Card>
      </div>
    </Space>
  );
}
