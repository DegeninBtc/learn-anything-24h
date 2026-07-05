export const learningSessions = [
  {
    id: "baseline",
    stageIndex: 0,
    title: "完成学习基线",
    minutes: 20,
    path: "/mastery#baseline",
    evidence: "三道闭卷基线答案",
    completionIds: ["assessment:baseline"],
  },
  {
    id: "thesis-card",
    stageIndex: 0,
    title: "写出三句话主旨卡",
    minutes: 40,
    path: "/practice?exercise=三句话读懂全书",
    evidence: "三句话读书卡片",
    completionIds: ["exercise:三句话读懂全书"],
  },
  {
    id: "source-orientation",
    stageIndex: 1,
    title: "建立资料与章节坐标",
    minutes: 60,
    path: "/module/module-02",
    evidence: "阅读顺序与资料可信度标记",
    completionIds: ["module:module-02"],
  },
  {
    id: "story-reading",
    stageIndex: 1,
    title: "按因果链重读作者经历",
    minutes: 90,
    path: "/module/module-02",
    evidence: "困惑—训练—受挫—突破笔记",
  },
  {
    id: "structure-map",
    stageIndex: 1,
    title: "读懂结构图与关系图",
    minutes: 45,
    path: "/module/module-04",
    evidence: "一张手写或文字结构图",
    completionIds: ["module:module-04"],
  },
  {
    id: "story-output",
    stageIndex: 1,
    title: "完成八段式故事线",
    minutes: 45,
    path: "/practice?exercise=章节故事线复述",
    evidence: "八段式章节故事线",
    completionIds: ["exercise:章节故事线复述"],
  },
  {
    id: "concept-database",
    stageIndex: 2,
    title: "梳理十个核心概念",
    minutes: 75,
    path: "/module/module-03",
    evidence: "概念定义、关系与边界笔记",
    completionIds: ["module:module-03"],
  },
  {
    id: "concept-cards",
    stageIndex: 2,
    title: "制作五张概念讲解卡",
    minutes: 75,
    path: "/practice?exercise=五概念讲解卡",
    evidence: "五张概念卡",
    completionIds: ["exercise:五概念讲解卡"],
  },
  {
    id: "misconception-drill",
    stageIndex: 2,
    title: "完成反误读纠偏",
    minutes: 75,
    path: "/search?q=常见误解",
    evidence: "三组误读—纠正—例子",
  },
  {
    id: "concept-teachback",
    stageIndex: 2,
    title: "进行一次概念教回练习",
    minutes: 75,
    path: "/quiz?question=3",
    evidence: "不看资料讲清五个概念",
  },
  {
    id: "transfer-scene",
    stageIndex: 3,
    title: "选择一个真实迁移场景",
    minutes: 60,
    path: "/practice?exercise=迁移练习：我的靶心",
    evidence: "表面靶心与真正能力清单",
    completionIds: ["exercise:迁移练习：我的靶心"],
  },
  {
    id: "practice-design",
    stageIndex: 3,
    title: "设计可观察的微练习",
    minutes: 90,
    path: "/module/module-05",
    evidence: "动作、频率、指标与纠偏规则",
    completionIds: ["module:module-05"],
  },
  {
    id: "practice-run",
    stageIndex: 3,
    title: "执行一次迁移实验",
    minutes: 90,
    path: "/practice?exercise=迁移练习：我的靶心",
    evidence: "一次真实执行记录",
  },
  {
    id: "transfer-review",
    stageIndex: 3,
    title: "复盘控制与自然发生",
    minutes: 60,
    path: "/practice?exercise=迁移练习：我的靶心",
    evidence: "证据、偏差与下一次调整",
  },
  {
    id: "output-skeleton",
    stageIndex: 4,
    title: "搭建一页成果骨架",
    minutes: 90,
    path: "/output",
    evidence: "标题、主旨与三层结构",
  },
  {
    id: "output-story-concepts",
    stageIndex: 4,
    title: "填入故事线与关键概念",
    minutes: 90,
    path: "/output",
    evidence: "故事线与五个核心概念",
  },
  {
    id: "output-speech",
    stageIndex: 4,
    title: "写完三分钟讲稿",
    minutes: 120,
    path: "/practice?exercise=一页分享稿",
    evidence: "可计时试讲的完整讲稿",
    completionIds: ["exercise:一页分享稿"],
  },
  {
    id: "output-evidence",
    stageIndex: 4,
    title: "补证据并完成修订",
    minutes: 60,
    path: "/output",
    evidence: "至少两项资料依据与修订版",
    completionIds: ["artifact:citation-check"],
  },
  {
    id: "mastery-exam",
    stageIndex: 5,
    title: "完成闭卷掌握度考试",
    minutes: 90,
    path: "/mastery",
    evidence: "六部分答案与有效评分",
    completionIds: ["assessment:mastery"],
  },
  {
    id: "speech-rehearsal",
    stageIndex: 5,
    title: "完成试讲与最终成果",
    minutes: 60,
    path: "/output",
    evidence: "通过标准的一页成果",
    completionIds: ["artifact:one-page"],
  },
  {
    id: "spaced-review",
    stageIndex: 5,
    title: "安排间隔复习",
    minutes: 30,
    path: "/module/module-08",
    evidence: "Day 1/3/7/14 复习计划",
    completionIds: ["module:module-08"],
  },
];

export function sessionProgressId(session) {
  return `session:${session.id}`;
}

export function isLearningSessionComplete(session, completion = {}) {
  if (session.completionIds?.length) {
    return session.completionIds.every((id) => completion[id]?.completed);
  }
  return Boolean(completion[sessionProgressId(session)]?.completed);
}

export function sessionsForStage(stageIndex) {
  return learningSessions.filter((session) => session.stageIndex === stageIndex);
}

export function isLearningStageComplete(stageIndex, completion = {}) {
  const sessions = sessionsForStage(stageIndex);
  return sessions.length > 0 && sessions.every((session) => (
    isLearningSessionComplete(session, completion)
  ));
}

export function calculateSessionProgress(completion = {}) {
  const completed = learningSessions.filter((session) => (
    isLearningSessionComplete(session, completion)
  )).length;
  const plannedMinutes = learningSessions.reduce((sum, session) => sum + session.minutes, 0);
  const actualMinutes = learningSessions.reduce((sum, session) => (
    sum + Number(completion[sessionProgressId(session)]?.minutesSpent || 0)
  ), 0);
  return {
    actualMinutes,
    completed,
    percent: Math.round((completed / learningSessions.length) * 100),
    plannedMinutes,
    total: learningSessions.length,
  };
}
