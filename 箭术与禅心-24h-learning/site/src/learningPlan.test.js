import { describe, expect, it } from "vitest";
import {
  calculateSessionProgress,
  isLearningSessionComplete,
  isLearningStageComplete,
  learningSessions,
  sessionsForStage,
} from "./learningPlan.js";

describe("24-hour learning plan", () => {
  it("contains six executable stages totaling exactly 24 hours", () => {
    expect(new Set(learningSessions.map((session) => session.stageIndex)).size).toBe(6);
    expect(learningSessions.reduce((sum, session) => sum + session.minutes, 0)).toBe(24 * 60);
    expect(Array.from({ length: 6 }, (_, index) => sessionsForStage(index).length)
      .every((count) => count > 0)).toBe(true);
  });

  it("syncs a session with its linked learning evidence", () => {
    const session = learningSessions.find((item) => item.id === "mastery-exam");
    const completion = { "assessment:mastery": { completed: true } };
    expect(isLearningSessionComplete(session, completion)).toBe(true);
    expect(isLearningStageComplete(5, completion)).toBe(false);
  });

  it("tracks entered actual minutes independently from planned minutes", () => {
    const first = learningSessions.find((session) => !session.completionIds?.length);
    const result = calculateSessionProgress({
      [`session:${first.id}`]: { completed: true, minutesSpent: 25 },
    });
    expect(result).toMatchObject({
      actualMinutes: 25,
      completed: 1,
      plannedMinutes: 1440,
      total: learningSessions.length,
    });
  });
});
