import { learningData } from "./learningData.js";

const conceptCards = (learningData.databases.concepts || []).map((item, index) => ({
  id: `concept-${index + 1}`,
  tag: "核心概念",
  skill: "概念解释",
  front: `不用术语堆砌，解释「${item.concept}」。`,
  back: `${item.plain_language_explanation}\n\n现实例子：${item.example}\n\n容易误读：${item.common_misunderstanding}`,
}));

const craftedCards = [
  {
    id: "structure-three-layers",
    tag: "三层结构",
    skill: "故事结构",
    front: "《箭术与禅心》的表层、中层、深层分别在讲什么？",
    back: "表层是作者学习弓道的经历；中层是技术训练如何改变心态；深层是禅如何进入具体行动。",
  },
  {
    id: "structure-story-line",
    tag: "故事线",
    skill: "故事结构",
    front: "闭卷说出作者学习弓道的因果链。",
    back: "理性求知受限 → 进入弓道 → 练姿势与呼吸 → 在张力中等待 → 放箭受挫 → 师父纠偏 → 理解自然发生。",
  },
  {
    id: "structure-action-heart",
    tag: "动作到心性",
    skill: "故事结构",
    front: "为什么必须从动作讲到心性，而不能只讲禅理？",
    back: "本书的说服力来自姿势、呼吸、等待、放箭等具体训练。离开动作，禅很容易退化成无法验证的口号。",
  },
  {
    id: "structure-master",
    tag: "师徒传承",
    skill: "证据引用",
    front: "师父的示范和沉默，比直接解释多传递了什么？",
    back: "它传递动作时机、身体状态与判断标准，让学习者在练习和纠错中获得无法只靠文字交付的经验。",
  },
  {
    id: "misread-effort",
    tag: "反误读",
    skill: "反误读",
    front: "“放下控制”是否等于不努力？",
    back: "不是。先要精确、长期地训练基本功；放下的是焦虑自我对结果的强行操控，而不是训练本身。",
  },
  {
    id: "misread-target",
    tag: "反误读",
    skill: "反误读",
    front: "“靶心不是目的”是否等于结果不重要？",
    back: "不是。靶心仍提供方向和反馈，但不能成为证明自我的主人；它是镜子，不是终点。",
  },
  {
    id: "misread-technique",
    tag: "反误读",
    skill: "反误读",
    front: "“无艺之艺”是否等于不要技术？",
    back: "恰好相反。无艺之艺发生在技巧充分内化之后；没有基本功，只是没有技术。",
  },
  {
    id: "misread-mysticism",
    tag: "反误读",
    skill: "反误读",
    front: "怎样判断一段讲解是否滑向玄学口号？",
    back: "检查它能否同时给出一个书中动作、一个现实例子和一个可执行练习。只有“空、无、自然”等词不算解释。",
  },
  {
    id: "misread-familiarity",
    tag: "学习方法",
    skill: "元认知",
    front: "为什么“看答案觉得懂”不能算掌握？",
    back: "熟悉感不等于提取能力。必须先闭卷回答、给出例子，再用参考答案核对并记录缺口。",
  },
  {
    id: "transfer-four-questions",
    tag: "迁移方法",
    skill: "现实迁移",
    front: "把本书迁移到现实任务时，要问哪四个问题？",
    back: "我的靶心是什么？真正训练的能力是什么？我哪里因为太想做好而变形？下一次怎样加入基本功、呼吸、等待与自然行动？",
  },
  {
    id: "output-one-page",
    tag: "成果输出",
    skill: "表达答辩",
    front: "一页分享稿最少需要哪些部分？",
    back: "一句话主旨、三层结构、作者故事线、五个概念、现实迁移、3 分钟讲稿与一句收束。",
  },
  {
    id: "output-three-minutes",
    tag: "成果输出",
    skill: "表达答辩",
    front: "3 分钟分享为什么必须有故事推进？",
    back: "故事让听众看见作者如何从求知、受挫到理解。只堆概念会像鸡汤，无法说明观点如何被经验验证。",
  },
  {
    id: "evidence-rule",
    tag: "资料证据",
    skill: "证据引用",
    front: "解释作者原意时，怎样区分事实、推断和建议？",
    back: "事实要能回到原书章节、训练动作或师徒互动；跨场景解释标为推断；给学习者的做法明确标为建议。",
  },
];

export const flashcards = [...conceptCards, ...craftedCards];

