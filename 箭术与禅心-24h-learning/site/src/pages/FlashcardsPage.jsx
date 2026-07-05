import { useEffect, useMemo, useState } from "react";
import { Button, Card, Flex, Progress, Segmented, Space, Statistic, Tag, Typography, message } from "antd";
import { EyeOutlined, LeftOutlined, RightOutlined } from "@ant-design/icons";
import { Rating } from "ts-fsrs";
import { useSearchParams } from "react-router-dom";
import { flashcards } from "../flashcards.js";
import { useLearningStore } from "../lib/learningStore.js";
import { countDueReviews, latestAttemptsByQuestion } from "../lib/progress.js";

const { Title, Paragraph, Text } = Typography;
const ratingOptions = [
  { rating: Rating.Again, label: "重学", tone: "again" },
  { rating: Rating.Hard, label: "困难", tone: "hard" },
  { rating: Rating.Good, label: "掌握", tone: "good" },
  { rating: Rating.Easy, label: "熟练", tone: "easy" },
];

function cardKey(card) {
  return `flashcard:${card.id}`;
}

export default function FlashcardsPage() {
  const [searchParams] = useSearchParams();
  const attempts = useLearningStore((state) => state.attempts);
  const reviewCards = useLearningStore((state) => state.reviewCards);
  const rateQuestion = useLearningStore((state) => state.rateQuestion);
  const requestedCard = Math.max(0, Number.parseInt(searchParams.get("card") || "1", 10) - 1);
  const [mode, setMode] = useState(searchParams.get("mode") === "review" ? "到期复习" : "全部闪卡");
  const [position, setPosition] = useState(Number.isFinite(requestedCard) ? requestedCard : 0);
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  const latest = useMemo(() => latestAttemptsByQuestion(attempts), [attempts]);
  const dueCount = countDueReviews(reviewCards, new Date(), "flashcard:");
  const dueIndexes = flashcards.flatMap((card, index) => {
    const review = reviewCards[cardKey(card)];
    if (!review) return [];
    const due = new Date(review.due);
    return Number.isFinite(due.getTime()) && due <= new Date() ? [index] : [];
  });
  const activeIndexes = mode === "到期复习" && dueIndexes.length
    ? dueIndexes
    : flashcards.map((_, index) => index);
  const safePosition = Math.min(position, Math.max(activeIndexes.length - 1, 0));
  const current = flashcards[activeIndexes[safePosition]];
  const mastered = flashcards.filter((card) => (latest[cardKey(card)]?.rating || 0) >= Rating.Good).length;

  useEffect(() => {
    if (mode === "到期复习" && dueCount === 0) setMode("全部闪卡");
  }, [dueCount, mode]);

  const move = (offset) => {
    setPosition((value) => Math.min(Math.max(value + offset, 0), activeIndexes.length - 1));
    setRevealed(false);
  };

  return (
    <Space orientation="vertical" size={22} className="full-width">
      <div className="flashcard-summary">
        <Card className="flashcard-intro editorial-hero">
          <div className="hero-kicker">主动回忆 · 间隔复习</div>
          <Title level={1}>先在脑中拉弓，再翻面看答案</Title>
          <Paragraph>23 张中文闪卡已经过人工重写，覆盖概念、结构、反误读、迁移、表达与证据。</Paragraph>
          <Segmented
            value={mode}
            options={[
              "全部闪卡",
              { label: `到期复习 ${dueCount}`, value: "到期复习", disabled: dueCount === 0 },
            ]}
            onChange={(value) => {
              setMode(value);
              setPosition(0);
              setRevealed(false);
            }}
          />
        </Card>
        <Card className="metrics-card target-metric">
          <div className="target-rings" aria-hidden="true"><i /><i /><i /><b>{mastered}</b></div>
          <Statistic title="已掌握闪卡" value={mastered} suffix={`/ ${flashcards.length}`} />
          <Progress percent={Math.round((mastered / flashcards.length) * 100)} showInfo={false} />
          <Text type="secondary">到期 {dueCount} 张</Text>
        </Card>
      </div>

      <Card className="flashcard-stage">
        <Flex justify="space-between" align="center" gap={12} wrap>
          <Text strong>{safePosition + 1} / {activeIndexes.length}</Text>
          <Space><Tag>{current.tag}</Tag><Tag color="volcano">{current.skill}</Tag></Space>
        </Flex>
        <button
          type="button"
          className={`flashcard ${revealed ? "is-revealed" : ""}`}
          onClick={() => setRevealed((value) => !value)}
          aria-label={revealed ? "隐藏答案" : "显示答案"}
        >
          <span className="flashcard-face flashcard-front">
            <small>闭卷回答</small>
            <strong>{current.front}</strong>
            <em><EyeOutlined /> 想好后点击翻面</em>
          </span>
          <span className="flashcard-face flashcard-back">
            <small>参考要点</small>
            <strong>{current.back}</strong>
            <em>比较的是理解结构，不是逐字一致</em>
          </span>
        </button>

        {revealed && (
          <div className="flashcard-rating">
            <Text strong>这次回忆有多稳？</Text>
            <Flex gap={10} wrap>
              {ratingOptions.map((option) => (
                <Button
                  key={option.rating}
                  className={`rating-${option.tone}`}
                  loading={saving}
                  onClick={async () => {
                    setSaving(true);
                    try {
                      const result = await rateQuestion({
                        questionId: cardKey(current),
                        answer: current.front,
                        rating: option.rating,
                      });
                      message.success(`已排入复习：${new Date(result.review.due).toLocaleDateString("zh-CN")}`);
                      move(1);
                    } finally {
                      setSaving(false);
                    }
                  }}
                >
                  {option.label}
                </Button>
              ))}
            </Flex>
          </div>
        )}

        <Flex justify="space-between">
          <Button icon={<LeftOutlined />} disabled={safePosition === 0} onClick={() => move(-1)}>上一张</Button>
          <Button icon={<RightOutlined />} iconPlacement="end" disabled={safePosition >= activeIndexes.length - 1} onClick={() => move(1)}>下一张</Button>
        </Flex>
      </Card>
    </Space>
  );
}
