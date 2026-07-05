import { Rating } from "ts-fsrs";
import { isLearningSessionComplete } from "../learningPlan.js";
import { latestAttemptsByQuestion } from "./progress.js";

const SKILL_DIMENSIONS = [
  {
    skill: "主旨提炼",
    exercises: ["三句话读懂全书"],
    questionIndexes: [0],
  },
  {
    skill: "故事结构",
    exercises: ["章节故事线复述"],
    questionIndexes: [1, 6, 7],
  },
  {
    skill: "概念解释",
    exercises: ["五概念讲解卡"],
    questionIndexes: [2, 8, 9],
  },
  {
    skill: "反误读",
    questionIndexes: [5, 10, 11, 16],
  },
  {
    skill: "现实迁移",
    exercises: ["迁移练习：我的靶心"],
    questionIndexes: [3, 12, 13, 14],
  },
  {
    skill: "表达答辩",
    exercises: ["一页分享稿"],
    questionIndexes: [4, 15, 17],
  },
  {
    skill: "证据引用",
    completionIds: ["module:module-02", "module:module-06", "artifact:citation-check"],
  },
  {
    skill: "元认知",
    completionIds: ["assessment:baseline", "assessment:mastery"],
  },
];

function questionId(index) {
  return `question:${index}`;
}

function attemptScore(attempt) {
  if (!attempt) return 0;
  if (attempt.rating === Rating.Easy) return 100;
  if (attempt.rating === Rating.Good) return 75;
  if (attempt.rating === Rating.Hard) return 40;
  return 10;
}

function plannedTimeLabel(minutes) {
  const hours = Number(minutes || 0) / 60;
  return Number.isInteger(hours) ? `${hours} 小时` : `${minutes} 分钟`;
}

export function calculateSkillMastery({ completion = {}, attempts = [], questions = [] }) {
  const latestAttempts = latestAttemptsByQuestion(attempts);
  return SKILL_DIMENSIONS.map((dimension) => {
    const exerciseScores = (dimension.exercises || []).map((name) => (
      completion[`exercise:${name}`]?.completed ? 100 : 0
    ));
    const completionScores = (dimension.completionIds || []).map((id) => (
      completion[id]?.completed ? 100 : 0
    ));
    const questionScores = (dimension.questionIndexes || [])
      .filter((index) => questions[index])
      .map((index) => attemptScore(latestAttempts[questionId(index)]));
    const checkpoints = [...exerciseScores, ...completionScores, ...questionScores];
    return {
      skill: dimension.skill,
      score: checkpoints.length
        ? Math.round(checkpoints.reduce((sum, value) => sum + value, 0) / checkpoints.length)
        : 0,
    };
  });
}

export function calculateConceptMastery({ attempts = [], questions = [] }) {
  const latestAttempts = latestAttemptsByQuestion(attempts);
  const grouped = new Map();

  questions.forEach((question, index) => {
    const concept = question.related_concept || question.what_it_tests || "综合理解";
    const scores = grouped.get(concept) || [];
    scores.push(attemptScore(latestAttempts[questionId(index)]));
    grouped.set(concept, scores);
  });

  return [...grouped.entries()]
    .map(([concept, scores]) => ({
      concept,
      score: Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length),
    }))
    .sort((a, b) => b.score - a.score || a.concept.localeCompare(b.concept, "zh-CN"));
}

export function getNextLearningAction({
  completion = {},
  attempts = [],
  dueQuestionReviews = 0,
  dueFlashcardReviews = 0,
  exercises = [],
  modules = [],
  questions = [],
  sessions = [],
}) {
  if (dueQuestionReviews > 0) {
    return {
      eyebrow: "间隔复习",
      title: `先复习 ${dueQuestionReviews} 道到期题`,
      description: "到期复习优先于继续摄入新内容，避免刚学会的概念快速遗忘。",
      label: "开始到期复习",
      path: "/quiz?mode=review",
    };
  }

  if (dueFlashcardReviews > 0) {
    return {
      eyebrow: "记忆巩固",
      title: `复习 ${dueFlashcardReviews} 张到期闪卡`,
      description: "先主动回忆，再翻面核对；不要把熟悉感误当成掌握。",
      label: "开始闪卡复习",
      path: "/flashcards?mode=review",
    };
  }

  if (sessions.length) {
    const incompleteSession = sessions.find((session) => (
      !isLearningSessionComplete(session, completion)
    ));
    if (incompleteSession) {
      return {
        eyebrow: `24 小时路线 · 第 ${incompleteSession.stageIndex + 1} 阶段`,
        title: incompleteSession.title,
        description: `计划 ${plannedTimeLabel(incompleteSession.minutes)}；完成证据：${incompleteSession.evidence}。`,
        label: "继续本次会话",
        path: incompleteSession.path,
      };
    }
    return {
      eyebrow: "24 小时学习闭环完成",
      title: "保持复习，准备对外分享",
      description: "全部会话已经完成；继续处理到期复习，并用真实听众检验讲述。",
      label: "查看完整旅程",
      path: "/journey",
    };
  }

  if (!completion["assessment:baseline"]?.completed) {
    return {
      eyebrow: "学习起点",
      title: "先完成 8 分钟基线测试",
      description: "预测分数、闭卷回答三个关键问题，再决定从哪里开始。",
      label: "开始基线测试",
      path: "/mastery#baseline",
    };
  }

  const incompleteModule = modules.find((module) => !completion[`module:${module.id}`]?.completed);
  if (incompleteModule) {
    return {
      eyebrow: "理解与复盘",
      title: incompleteModule.title,
      description: "阅读重点资料，写下三个发现和一个仍未解决的问题。",
      label: "打开学习内容",
      path: `/module/${incompleteModule.id}`,
    };
  }

  const incompleteExercise = exercises.find((item) => (
    !completion[`exercise:${item.exercise_name}`]?.completed
  ));
  if (incompleteExercise) {
    return {
      eyebrow: "最小练习",
      title: incompleteExercise.exercise_name,
      description: `${incompleteExercise.instructions} 预计 ${incompleteExercise.time_needed}。`,
      label: "打开练习",
      path: `/practice?exercise=${encodeURIComponent(incompleteExercise.exercise_name)}`,
    };
  }

  const latestAttempts = latestAttemptsByQuestion(attempts);
  const unansweredIndex = questions.findIndex((_, index) => !latestAttempts[questionId(index)]);
  if (unansweredIndex >= 0) {
    return {
      eyebrow: "主动回忆",
      title: `完成第 ${unansweredIndex + 1} 道测验`,
      description: "先凭记忆回答，再对照参考答案自评。",
      label: "继续测验",
      path: `/quiz?question=${unansweredIndex + 1}`,
    };
  }

  if (!completion["artifact:one-page"]?.completed) {
    return {
      eyebrow: "最终输出",
      title: "整理最终分享稿",
      description: "检查一页输出是否包含主旨、结构、关键概念、现实迁移和可执行练习。",
      label: "检查最终输出",
      path: "/output",
    };
  }

  return {
    eyebrow: "学习闭环完成",
    title: "进入复盘与巩固",
    description: "回看薄弱概念、间隔复习计划和下一步练习，让成果稳定下来。",
    label: "查看复盘计划",
    path: "/module/module-08",
  };
}
