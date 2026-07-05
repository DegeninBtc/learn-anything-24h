import { describe, expect, it } from "vitest";
import {
  calculateConceptMastery,
  calculateSkillMastery,
  getNextLearningAction,
} from "./learningInsights.js";

const questions = [
  { related_concept: "技艺即修行" },
  { related_concept: "技术与精神的关系" },
  { related_concept: "不放箭的放箭" },
];

describe("learning insights", () => {
  it("does not claim mastery before the learner acts", () => {
    expect(calculateSkillMastery({ completion: {}, attempts: [], questions })
      .every((item) => item.score === 0)).toBe(true);
  });

  it("derives skill and concept mastery from completion and ratings", () => {
    const attempts = [{
      questionId: "question:0",
      rating: 4,
      answeredAt: new Date("2026-07-03"),
    }];
    const skill = calculateSkillMastery({
      completion: { "exercise:三句话读懂全书": { completed: true } },
      attempts,
      questions,
    });
    expect(skill.find((item) => item.skill === "主旨提炼")?.score).toBe(100);
    expect(calculateConceptMastery({ attempts, questions })[0]).toMatchObject({
      concept: "技艺即修行",
      score: 100,
    });
  });

  it("prioritizes due reviews over new work", () => {
    expect(getNextLearningAction({
      dueQuestionReviews: 2,
      completion: {},
      attempts: [],
      exercises: [],
      modules: [],
      questions,
    })).toMatchObject({
      label: "开始到期复习",
      path: "/quiz?mode=review",
    });
  });

  it("opens the recommended exercise on the practice page", () => {
    expect(getNextLearningAction({
      completion: { "assessment:baseline": { completed: true } },
      attempts: [],
      exercises: [{
        exercise_name: "章节故事线复述",
        instructions: "整理故事线",
        time_needed: "45 分钟",
      }],
      modules: [],
      questions: [],
    })).toMatchObject({
      label: "打开练习",
      path: "/practice?exercise=%E7%AB%A0%E8%8A%82%E6%95%85%E4%BA%8B%E7%BA%BF%E5%A4%8D%E8%BF%B0",
    });
  });

  it("routes to the output workbench before declaring the loop complete", () => {
    const attempts = questions.map((_, index) => ({
      questionId: `question:${index}`,
      rating: 3,
      answeredAt: new Date(`2026-07-0${index + 1}`),
    }));
    expect(getNextLearningAction({
      completion: { "assessment:baseline": { completed: true } },
      attempts,
      exercises: [],
      modules: [],
      questions,
    })).toMatchObject({
      label: "检查最终输出",
      path: "/output",
    });
  });

  it("follows the executable session plan when sessions are provided", () => {
    expect(getNextLearningAction({
      completion: {},
      sessions: [{
        id: "baseline",
        stageIndex: 0,
        title: "完成学习基线",
        minutes: 20,
        path: "/mastery#baseline",
        evidence: "三道基线答案",
        completionIds: ["assessment:baseline"],
      }],
    })).toMatchObject({
      title: "完成学习基线",
      label: "继续本次会话",
      path: "/mastery#baseline",
    });
  });
});
