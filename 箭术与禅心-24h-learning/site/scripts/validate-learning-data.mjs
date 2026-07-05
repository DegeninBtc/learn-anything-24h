import { z } from "zod";
import { learningData } from "../src/learningData.js";
import { learningSessions } from "../src/learningPlan.js";

const docSchema = z.object({
  path: z.string().min(1),
  kind: z.enum(["article", "table"]),
  html: z.string().min(1),
});
const moduleSchema = z.object({
  id: z.string().regex(/^module-\d{2}$/),
  title: z.string().min(1),
  description: z.string().min(1),
  docs: z.array(docSchema).min(1),
});
const routeSchema = z.object({
  stage: z.string().min(1),
  hours: z.string().min(1),
  focus: z.string().min(1),
  output: z.string().min(1),
});
const dataSchema = z.object({
  topic: z.string().min(1),
  theme: z.object({
    className: z.string().min(1),
    label: z.string().min(1),
    summary: z.string().min(1),
  }),
  modules: z.array(moduleSchema).min(1),
  route: z.array(routeSchema).min(1),
  databases: z.object({
    concepts: z.array(z.record(z.string(), z.string())).min(1),
    resources: z.array(z.record(z.string(), z.string())).min(1),
    examples: z.array(z.record(z.string(), z.string())).min(1),
    exercises: z.array(z.record(z.string(), z.string())).min(1),
    mistakes: z.array(z.record(z.string(), z.string())).min(1),
    questions: z.array(z.record(z.string(), z.string())).min(1),
  }),
});

const parsed = dataSchema.safeParse(learningData);
if (!parsed.success) {
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

const moduleIds = learningData.modules.map((module) => module.id);
if (new Set(moduleIds).size !== moduleIds.length) {
  throw new Error("Module ids must be unique.");
}

const docPaths = learningData.modules.flatMap((module) => module.docs.map((doc) => doc.path));
if (new Set(docPaths).size !== docPaths.length) {
  throw new Error("Document paths must be unique.");
}

const requiredLearningAssets = [
  "03_知识数据库/examples.csv",
  "05_练习任务/一页读书分享稿.md",
  "08_复盘测试/human_skill_tree_mastery_exam.md",
  "08_复盘测试/human_skill_tree_rubric.md",
  "08_复盘测试/skill_anything_assisted_learning.md",
  "08_复盘测试/spaced_review_plan.md",
  "09_Codex对话/context_manifest.json",
  "09_小红书文章/箭术与禅心_小红书发布稿.md",
];
const missingLearningAssets = requiredLearningAssets.filter((path) => !docPaths.includes(path));
if (missingLearningAssets.length) {
  throw new Error(`Learner-facing assets are missing from the site: ${missingLearningAssets.join(", ")}`);
}

const placeholderPatterns = [
  "请用自己的话回答一个关于",
  "请用人话解释一个核心概念，并举一个例子。",
  "请说明这个主题的一个组成部分和另一个部分有什么关系。",
  "核心概念1",
  "核心概念2",
  "记录可以模仿的案例。",
  "选择资料库中的一个高质量案例",
  "我已经会什么：",
];
const combinedHtml = learningData.modules.flatMap((module) => module.docs.map((doc) => doc.html)).join("\n");
for (const pattern of placeholderPatterns) {
  if (combinedHtml.includes(pattern)) {
    throw new Error(`Generic placeholder content remains: ${pattern}`);
  }
}

const routeHours = learningData.route.reduce((sum, item) => sum + Number.parseFloat(item.hours || "0"), 0);
if (routeHours !== 24) {
  throw new Error(`Expected a 24-hour route, received ${routeHours} hours.`);
}

const sessionMinutes = learningSessions.reduce((sum, session) => sum + session.minutes, 0);
if (sessionMinutes !== 24 * 60) {
  throw new Error(`Expected 1440 planned session minutes, received ${sessionMinutes}.`);
}
if (new Set(learningSessions.map((session) => session.id)).size !== learningSessions.length) {
  throw new Error("Learning session ids must be unique.");
}
const coveredStages = new Set(learningSessions.map((session) => session.stageIndex));
if (learningData.route.some((_, index) => !coveredStages.has(index))) {
  throw new Error("Every learning route stage must contain at least one executable session.");
}

if (learningData.databases.questions.length < 18) {
  throw new Error(`Expected at least 18 quiz questions, received ${learningData.databases.questions.length}.`);
}

const requiredQuestionTypes = ["主旨", "理解", "概念", "纠错", "迁移", "表达"];
const availableQuestionTypes = new Set(
  learningData.databases.questions.map((question) => question.question_type),
);
const missingQuestionTypes = requiredQuestionTypes.filter((type) => !availableQuestionTypes.has(type));
if (missingQuestionTypes.length) {
  throw new Error(`Quiz coverage is missing: ${missingQuestionTypes.join(", ")}.`);
}

console.log(`Validated ${learningData.modules.length} modules, ${docPaths.length} documents, and ${learningData.databases.questions.length} quiz questions.`);
