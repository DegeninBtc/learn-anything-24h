import { describe, expect, it } from "vitest";
import { attemptSignature, parseLearningBackup, summarizeLearningBackup } from "./learningBackup.js";

const validBackup = {
  version: 1,
  exportedAt: "2026-07-03T00:00:00.000Z",
  completion: {
    "module:module-01": {
      id: "module:module-01",
      completed: true,
      minutesSpent: 35,
      updatedAt: "2026-07-03T00:00:00.000Z",
    },
  },
  notes: {
    "module-note:module-01": {
      id: "module-note:module-01",
      text: "我的笔记",
      updatedAt: "2026-07-03T00:00:00.000Z",
    },
  },
  attempts: [{
    id: 1,
    questionId: "question:0",
    answer: "回答",
    rating: 3,
    answeredAt: "2026-07-03T00:00:00.000Z",
  }],
  reviewCards: {},
};

describe("learning backup", () => {
  it("validates and normalizes exported dates", () => {
    const parsed = parseLearningBackup(JSON.stringify(validBackup));
    expect(parsed.exportedAt).toBeInstanceOf(Date);
    expect(parsed.completion["module:module-01"].updatedAt).toBeInstanceOf(Date);
    expect(parsed.completion["module:module-01"].minutesSpent).toBe(35);
  });

  it("shows a restore preview summary", () => {
    expect(summarizeLearningBackup(parseLearningBackup(validBackup))).toMatchObject({
      progress: 1,
      notes: 1,
      attempts: 1,
      reviews: 0,
    });
  });

  it("rejects invalid or unsupported files", () => {
    expect(() => parseLearningBackup("{broken")).toThrow("有效的 JSON");
    expect(() => parseLearningBackup({ ...validBackup, version: 2 })).toThrow("版本不受支持");
  });

  it("deduplicates attempts using stable content", () => {
    const parsed = parseLearningBackup(validBackup);
    expect(attemptSignature(parsed.attempts[0])).toContain("question:0");
  });
});
