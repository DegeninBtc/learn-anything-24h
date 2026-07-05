import { create } from "zustand";
import { clearLearningData, learningDb } from "./learningDb.js";
import { attemptSignature, parseLearningBackup } from "./learningBackup.js";
import {
  attemptSchema,
  cardSchema,
  noteSchema,
  progressSchema,
  reviewRecordSchema,
} from "./learningSchemas.js";

let schedulerPromise;

async function getScheduler() {
  if (!schedulerPromise) {
    schedulerPromise = import("ts-fsrs").then(({ createEmptyCard, fsrs }) => ({
      createEmptyCard,
      scheduler: fsrs({
        request_retention: 0.9,
        maximum_interval: 3650,
        enable_fuzz: true,
      }),
    }));
  }
  return schedulerPromise;
}

function validRecords(records, schema) {
  return records.flatMap((record) => {
    const parsed = schema.safeParse(record);
    return parsed.success ? [parsed.data] : [];
  });
}

function recordsById(records, key = "id") {
  return Object.fromEntries(records.map((record) => [record[key], record]));
}

async function readLearningState() {
  const [progressRows, noteRows, attemptRows, reviewRows] = await Promise.all([
    learningDb.progress.toArray(),
    learningDb.notes.toArray(),
    learningDb.attempts.toArray(),
    learningDb.reviewCards.toArray(),
  ]);
  return {
    completion: recordsById(validRecords(progressRows, progressSchema)),
    notes: recordsById(validRecords(noteRows, noteSchema)),
    attempts: validRecords(attemptRows, attemptSchema),
    reviewCards: recordsById(validRecords(reviewRows, reviewRecordSchema), "questionId"),
  };
}

function newerRecord(imported, existing) {
  if (!existing) return imported;
  return new Date(imported.updatedAt) > new Date(existing.updatedAt) ? imported : existing;
}

export const useLearningStore = create((set, get) => ({
  hydrated: false,
  hydrating: false,
  completion: {},
  notes: {},
  attempts: [],
  reviewCards: {},

  hydrate: async () => {
    if (get().hydrated || get().hydrating) return;
    set({ hydrating: true });
    try {
      const snapshot = await readLearningState();
      set({ ...snapshot, hydrated: true, hydrating: false });
    } catch (error) {
      console.error("无法读取本地学习数据", error);
      set({ hydrated: true, hydrating: false });
    }
  },

  setCompleted: async (id, completed) => {
    const normalizedId = String(id).slice(0, 240);
    const previous = get().completion[normalizedId];
    const parsed = progressSchema.parse({
      ...previous,
      id: normalizedId,
      completed: Boolean(completed),
      updatedAt: new Date(),
    });
    set((state) => ({ completion: { ...state.completion, [parsed.id]: parsed } }));
    try {
      await learningDb.progress.put(parsed);
    } catch (error) {
      set((state) => {
        const next = { ...state.completion };
        if (previous) next[parsed.id] = previous;
        else delete next[parsed.id];
        return { completion: next };
      });
      throw error;
    }
  },

  setMinutesSpent: async (id, minutesSpent) => {
    const normalizedId = String(id).slice(0, 240);
    const previous = get().completion[normalizedId];
    const parsed = progressSchema.parse({
      ...previous,
      id: normalizedId,
      completed: Boolean(previous?.completed),
      minutesSpent: Math.max(0, Math.round(Number(minutesSpent) || 0)),
      updatedAt: new Date(),
    });
    set((state) => ({ completion: { ...state.completion, [parsed.id]: parsed } }));
    try {
      await learningDb.progress.put(parsed);
    } catch (error) {
      set((state) => {
        const next = { ...state.completion };
        if (previous) next[parsed.id] = previous;
        else delete next[parsed.id];
        return { completion: next };
      });
      throw error;
    }
  },

  saveNote: async (id, text) => {
    const record = {
      id: String(id).slice(0, 240),
      text: String(text || "").slice(0, 12000),
      updatedAt: new Date(),
    };
    const parsed = noteSchema.parse(record);
    await learningDb.notes.put(parsed);
    set((state) => ({ notes: { ...state.notes, [parsed.id]: parsed } }));
  },

  rateQuestion: async ({ questionId, answer, rating }) => {
    const now = new Date();
    const { createEmptyCard, scheduler } = await getScheduler();
    const existing = get().reviewCards[questionId];
    const parsedCard = cardSchema.safeParse(existing?.card);
    const card = parsedCard.success ? parsedCard.data : createEmptyCard(now);
    const scheduled = scheduler.next(card, now, rating);
    const reviewRecord = reviewRecordSchema.parse({
      questionId,
      due: scheduled.card.due,
      card: scheduled.card,
      updatedAt: now,
    });
    const attempt = attemptSchema.parse({
      questionId,
      answer: String(answer || "").slice(0, 12000),
      rating,
      answeredAt: now,
    });

    let attemptId;
    await learningDb.transaction("rw", learningDb.attempts, learningDb.reviewCards, async () => {
      attemptId = await learningDb.attempts.add(attempt);
      await learningDb.reviewCards.put(reviewRecord);
    });

    const savedAttempt = { ...attempt, id: attemptId };
    set((state) => ({
      attempts: [...state.attempts, savedAttempt],
      reviewCards: { ...state.reviewCards, [questionId]: reviewRecord },
    }));
    return { attempt: savedAttempt, review: reviewRecord };
  },

  undoLatestAttempt: async (questionId) => {
    const storedAttempts = validRecords(
      await learningDb.attempts.where("questionId").equals(questionId).toArray(),
      attemptSchema,
    ).sort((a, b) => new Date(a.answeredAt) - new Date(b.answeredAt));
    const removed = storedAttempts.at(-1);
    if (!removed?.id) return null;

    const remaining = storedAttempts.slice(0, -1);
    const { createEmptyCard, scheduler } = await getScheduler();
    let reviewRecord = null;
    if (remaining.length) {
      let card = createEmptyCard(new Date(remaining[0].answeredAt));
      remaining.forEach((attempt) => {
        card = scheduler.next(card, new Date(attempt.answeredAt), attempt.rating).card;
      });
      const lastAttempt = remaining.at(-1);
      reviewRecord = reviewRecordSchema.parse({
        questionId,
        due: card.due,
        card,
        updatedAt: lastAttempt.answeredAt,
      });
    }

    await learningDb.transaction("rw", learningDb.attempts, learningDb.reviewCards, async () => {
      await learningDb.attempts.delete(removed.id);
      if (reviewRecord) await learningDb.reviewCards.put(reviewRecord);
      else await learningDb.reviewCards.delete(questionId);
    });

    set((state) => {
      const nextReviews = { ...state.reviewCards };
      if (reviewRecord) nextReviews[questionId] = reviewRecord;
      else delete nextReviews[questionId];
      return {
        attempts: state.attempts.filter((attempt) => attempt.id !== removed.id),
        reviewCards: nextReviews,
      };
    });
    return removed;
  },

  resetAll: async () => {
    await clearLearningData();
    set({ completion: {}, notes: {}, attempts: [], reviewCards: {}, hydrated: true, hydrating: false });
  },

  importBackup: async (input, mode = "merge") => {
    const backup = parseLearningBackup(input);
    await learningDb.transaction(
      "rw",
      learningDb.progress,
      learningDb.notes,
      learningDb.attempts,
      learningDb.reviewCards,
      async () => {
        if (mode === "replace") {
          await Promise.all([
            learningDb.progress.clear(),
            learningDb.notes.clear(),
            learningDb.attempts.clear(),
            learningDb.reviewCards.clear(),
          ]);
          await learningDb.progress.bulkPut(Object.values(backup.completion));
          await learningDb.notes.bulkPut(Object.values(backup.notes));
          await learningDb.attempts.bulkAdd(backup.attempts.map(({ id: _id, ...attempt }) => attempt));
          await learningDb.reviewCards.bulkPut(Object.values(backup.reviewCards));
          return;
        }

        const [existingProgress, existingNotes, existingAttempts, existingReviews] = await Promise.all([
          learningDb.progress.toArray(),
          learningDb.notes.toArray(),
          learningDb.attempts.toArray(),
          learningDb.reviewCards.toArray(),
        ]);
        const progressById = recordsById(existingProgress);
        const notesById = recordsById(existingNotes);
        const reviewsById = recordsById(existingReviews, "questionId");
        const attemptSignatures = new Set(existingAttempts.map(attemptSignature));
        const newAttempts = backup.attempts
          .filter((attempt) => !attemptSignatures.has(attemptSignature(attempt)))
          .map(({ id: _id, ...attempt }) => attempt);

        await learningDb.progress.bulkPut(
          Object.values(backup.completion).map((record) => newerRecord(record, progressById[record.id])),
        );
        await learningDb.notes.bulkPut(
          Object.values(backup.notes).map((record) => newerRecord(record, notesById[record.id])),
        );
        if (newAttempts.length) await learningDb.attempts.bulkAdd(newAttempts);
        await learningDb.reviewCards.bulkPut(
          Object.values(backup.reviewCards).map((record) => (
            newerRecord(record, reviewsById[record.questionId])
          )),
        );
      },
    );
    const snapshot = await readLearningState();
    set({ ...snapshot, hydrated: true, hydrating: false });
    return snapshot;
  },

  exportData: () => {
    const { completion, notes, attempts, reviewCards } = get();
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      completion,
      notes,
      attempts,
      reviewCards,
    };
  },
}));
