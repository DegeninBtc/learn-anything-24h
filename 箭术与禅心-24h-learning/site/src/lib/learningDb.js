import Dexie from "dexie";

export const learningDb = new Dexie("archery-zen-learning");

learningDb.version(1).stores({
  progress: "&id, completed, updatedAt",
  notes: "&id, updatedAt",
  attempts: "++id, questionId, answeredAt, rating",
  reviewCards: "&questionId, due, updatedAt",
});

export async function clearLearningData() {
  await learningDb.transaction(
    "rw",
    learningDb.progress,
    learningDb.notes,
    learningDb.attempts,
    learningDb.reviewCards,
    async () => {
      await Promise.all([
        learningDb.progress.clear(),
        learningDb.notes.clear(),
        learningDb.attempts.clear(),
        learningDb.reviewCards.clear(),
      ]);
    },
  );
}
