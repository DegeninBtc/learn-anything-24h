import { describe, expect, it } from "vitest";
import {
  calculateLearningProgress,
  countDueReviews,
  filterAttemptsByPrefix,
  latestAttemptsByQuestion,
} from "./progress.js";

describe("learning progress", () => {
  it("counts completed modules, exercises and mastered questions", () => {
    const result = calculateLearningProgress({
      completion: {
        "module:module-01": { completed: true },
        "exercise:练习一": { completed: true },
      },
      attempts: [
        { questionId: "question:0", rating: 2, answeredAt: new Date("2026-01-01") },
        { questionId: "question:0", rating: 3, answeredAt: new Date("2026-01-02") },
      ],
      moduleIds: ["module-01", "module-02"],
      exerciseIds: ["练习一"],
      questionIds: ["question:0"],
    });

    expect(result).toEqual({
      completed: 3,
      total: 4,
      completedItems: 2,
      masteredQuestions: 1,
      percent: 75,
    });
  });

  it("uses the latest attempt for each question", () => {
    const attempts = latestAttemptsByQuestion([
      { questionId: "q1", rating: 4, answeredAt: "2026-01-02T00:00:00Z" },
      { questionId: "q1", rating: 1, answeredAt: "2026-01-03T00:00:00Z" },
    ]);
    expect(attempts.q1.rating).toBe(1);
  });

  it("keeps quiz and flashcard attempt families separate", () => {
    const attempts = [
      { questionId: "question:0", rating: 3, answeredAt: "2026-01-02T00:00:00Z" },
      { questionId: "flashcard:one", rating: 4, answeredAt: "2026-01-03T00:00:00Z" },
    ];
    expect(filterAttemptsByPrefix(attempts, "question:")).toHaveLength(1);
    expect(Object.keys(latestAttemptsByQuestion(attempts, "question:"))).toEqual(["question:0"]);
  });

  it("counts only valid review dates that are due", () => {
    const now = new Date("2026-07-02T12:00:00Z");
    expect(countDueReviews({
      due: { due: new Date("2026-07-01T12:00:00Z") },
      future: { due: new Date("2026-07-03T12:00:00Z") },
      invalid: { due: "not-a-date" },
    }, now)).toBe(1);
  });

  it("can count one review family without mixing flashcards and questions", () => {
    const now = new Date("2026-07-02T12:00:00Z");
    const reviews = {
      question: { questionId: "question:1", due: new Date("2026-07-01T12:00:00Z") },
      flashcard: { questionId: "flashcard:one", due: new Date("2026-07-01T12:00:00Z") },
    };
    expect(countDueReviews(reviews, now, "question:")).toBe(1);
    expect(countDueReviews(reviews, now, "flashcard:")).toBe(1);
  });
});
