import { describe, expect, it } from "vitest";
import { evaluateArtifact, evaluateMastery } from "./completionRules.js";

describe("completion rules", () => {
  it("does not pass mastery when answers are empty even if scores are high", () => {
    const result = evaluateMastery({
      answers: {},
      scores: { A: 20, B: 25, C: 15, D: 20, E: 10, F: 10 },
    });
    expect(result.total).toBe(100);
    expect(result.answersReady).toBe(false);
    expect(result.passed).toBe(false);
  });

  it("passes mastery only when answers and score thresholds are satisfied", () => {
    const answers = Object.fromEntries(
      ["A", "B", "C", "D", "E", "F"].map((id) => [id, `${id}：这是超过二十个字的闭卷回答，用于验证真实作答。`]),
    );
    expect(evaluateMastery({
      answers,
      scores: { A: 16, B: 20, C: 12, D: 15, E: 9, F: 8 },
    }).passed).toBe(true);
  });

  it("requires a complete, evidenced artifact before marking it done", () => {
    const incomplete = evaluateArtifact({
      title: "足够长的标题",
      thesis: "这是一句已经足够长的核心主旨。",
      concepts: ["无我", "无艺之艺", "技艺即修行"],
    });
    expect(incomplete.complete).toBe(false);
    expect(incomplete.missing).toContain("至少两项资料依据");

    const complete = evaluateArtifact({
      title: "《箭术与禅心》：最难的不是命中",
      thesis: "技艺既需要充分训练，也需要放下对结果的强迫控制。",
      surface: "作者在日本学习弓道并不断经历失败与纠偏的表层故事。",
      middle: "姿势、呼吸、等待与放箭共同构成从技术进入心性的训练。",
      deep: "真正主题是自我如何退出过度控制，让行动在准备成熟后自然发生。",
      story: "作者先试图用知识理解禅，随后进入弓道训练，在动作、呼吸、等待和一次次失败中受师父纠正，最终明白靶心只是照见状态的镜子，而技艺会在充分训练后变成自然行动；通过考试只是下一段修行的开始。",
      concepts: ["无我", "无艺之艺", "技艺即修行", "靶心不是目的", "呼吸与等待"],
      application: "把它迁移到写作时，我会先规定材料准备和草稿时间，再把评价留到第二轮，记录自己何时因为急于写好而破坏动作，并据此调整下一次练习。",
      speech: "这是一个超过三百字的讲稿。".repeat(30),
      closing: "保留靶心，但不要让靶心接管动作。",
      sources: ["原书", "章节笔记"],
    });
    expect(complete.complete).toBe(true);
    expect(complete.percent).toBe(100);
  });
});
