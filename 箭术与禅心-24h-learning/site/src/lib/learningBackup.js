import { z } from "zod";
import {
  attemptSchema,
  noteSchema,
  progressSchema,
  reviewRecordSchema,
} from "./learningSchemas.js";

const backupSchema = z.object({
  version: z.literal(1),
  exportedAt: z.coerce.date(),
  completion: z.record(z.string(), progressSchema),
  notes: z.record(z.string(), noteSchema),
  attempts: z.array(attemptSchema),
  reviewCards: z.record(z.string(), reviewRecordSchema),
});

export function parseLearningBackup(input) {
  let raw = input;
  if (typeof input === "string") {
    try {
      raw = JSON.parse(input);
    } catch {
      throw new Error("文件不是有效的 JSON。");
    }
  }

  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error("备份结构不完整或版本不受支持。");
  }
  return parsed.data;
}

export function summarizeLearningBackup(backup) {
  return {
    progress: Object.keys(backup.completion).length,
    notes: Object.values(backup.notes).filter((note) => note.text.trim()).length,
    attempts: backup.attempts.length,
    reviews: Object.keys(backup.reviewCards).length,
    exportedAt: backup.exportedAt,
  };
}

export function attemptSignature(attempt) {
  return [
    attempt.questionId,
    new Date(attempt.answeredAt).toISOString(),
    attempt.rating,
    attempt.answer,
  ].join("\u241f");
}
