import {
  Button,
  Card,
  Checkbox,
  Flex,
  InputNumber,
  Progress,
  Space,
  Tag,
  Typography,
  message,
} from "antd";
import { ArrowRightOutlined, CheckOutlined, ClockCircleOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { learningData } from "../learningData.js";
import {
  calculateSessionProgress,
  isLearningSessionComplete,
  learningSessions,
  sessionProgressId,
  sessionsForStage,
} from "../learningPlan.js";
import { useLearningStore } from "../lib/learningStore.js";

const { Title, Paragraph, Text } = Typography;

function hoursLabel(minutes) {
  const hours = Number(minutes || 0) / 60;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} 小时`;
}

export default function JourneyPage() {
  const navigate = useNavigate();
  const completion = useLearningStore((state) => state.completion);
  const setCompleted = useLearningStore((state) => state.setCompleted);
  const setMinutesSpent = useLearningStore((state) => state.setMinutesSpent);
  const progress = calculateSessionProgress(completion);

  const updateSession = async (session, completed) => {
    try {
      await setCompleted(sessionProgressId(session), completed);
    } catch {
      message.error("会话状态保存失败，请重试");
    }
  };

  return (
    <Space orientation="vertical" size={22} className="full-width">
      <Card className="journey-hero editorial-hero">
        <div className="hero-kicker">二十四小时 · 六次放箭</div>
        <Title level={1}>把阅读变成一条可见的修习路径</Title>
        <Paragraph>21 次会话合计 24 小时。每次只追一个能力、留下一个证据，并记录实际投入。</Paragraph>
        <div className="journey-progress-row">
          <Progress percent={progress.percent} showInfo={false} />
          <Text strong>{progress.completed} / {progress.total} 会话</Text>
        </div>
        <div className="journey-time-summary">
          <span><strong>24 小时</strong><small>计划投入</small></span>
          <span><strong>{hoursLabel(progress.actualMinutes)}</strong><small>实际投入</small></span>
          <span><strong>{progress.percent}%</strong><small>会话完成度</small></span>
        </div>
      </Card>

      <div className="bow-path" aria-label="24 小时学习旅程">
        <div className="bow-string" aria-hidden="true" />
        {learningData.route.map((stage, index) => {
          const sessions = sessionsForStage(index);
          const completedSessions = sessions.filter((session) => (
            isLearningSessionComplete(session, completion)
          )).length;
          const done = completedSessions === sessions.length;
          return (
            <Card key={stage.stage} className={`journey-stage ${done ? "is-complete" : ""}`}>
              <Flex justify="space-between" align="start" gap={16}>
                <div className="stage-index">{String(index + 1).padStart(2, "0")}</div>
                <Space wrap>
                  <Tag bordered={false}>{stage.hours}</Tag>
                  <Tag color={done ? "green" : "default"}>{completedSessions}/{sessions.length} 会话</Tag>
                </Space>
              </Flex>
              <Title level={3}>{stage.stage}</Title>
              <Paragraph>{stage.focus}</Paragraph>
              <div className="stage-output">
                <Text type="secondary">阶段作品</Text>
                <strong>{stage.output}</strong>
              </div>
              <Progress
                percent={Math.round((completedSessions / sessions.length) * 100)}
                showInfo={false}
                size="small"
              />
              <div className="journey-session-list">
                {sessions.map((session) => {
                  const sessionId = sessionProgressId(session);
                  const sessionDone = isLearningSessionComplete(session, completion);
                  const evidenceControlled = Boolean(session.completionIds?.length);
                  const actualMinutes = completion[sessionId]?.minutesSpent;
                  return (
                    <div key={session.id} className={`journey-session ${sessionDone ? "is-complete" : ""}`}>
                      <Checkbox
                        checked={sessionDone}
                        disabled={evidenceControlled}
                        onChange={(event) => updateSession(session, event.target.checked)}
                      >
                        <span className="journey-session-copy">
                          <strong>{session.title}</strong>
                          <small>
                            {session.evidence}
                            {evidenceControlled ? " · 完成对应证据后自动同步" : ""}
                          </small>
                        </span>
                      </Checkbox>
                      <div className="journey-session-actions">
                        <InputNumber
                          aria-label={`${session.title}实际投入分钟`}
                          min={0}
                          max={session.minutes * 4}
                          step={5}
                          placeholder={String(session.minutes)}
                          prefix={<ClockCircleOutlined />}
                          suffix="分钟"
                          value={actualMinutes}
                          onChange={(value) => {
                            setMinutesSpent(sessionId, value || 0)
                              .catch(() => message.error("实际用时保存失败"));
                          }}
                        />
                        <Button
                          type="text"
                          size="small"
                          icon={sessionDone ? <CheckOutlined /> : <ArrowRightOutlined />}
                          onClick={() => navigate(session.path)}
                        >
                          打开
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>
    </Space>
  );
}
