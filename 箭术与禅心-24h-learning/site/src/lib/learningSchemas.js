import { z } from "zod";

export const dateSchema = z.coerce.date();

export const progressSchema = z.object({
  id: z.string().min(1).max(240),
  completed: z.boolean(),
  minutesSpent: z.number().int().min(0).max(10080).optional(),
  updatedAt: dateSchema,
});

export const noteSchema = z.object({
  id: z.string().min(1).max(240),
  text: z.string().max(12000),
  updatedAt: dateSchema,
});

export const attemptSchema = z.object({
  id: z.number().int().positive().optional(),
  questionId: z.string().min(1).max(240),
  answer: z.string().max(12000),
  rating: z.number().int().min(1).max(4),
  answeredAt: dateSchema,
});

export const cardSchema = z.object({
  due: dateSchema,
  stability: z.number().finite().nonnegative(),
  difficulty: z.number().finite().nonnegative(),
  elapsed_days: z.number().finite().nonnegative(),
  scheduled_days: z.number().finite().nonnegative(),
  reps: z.number().int().nonnegative(),
  lapses: z.number().int().nonnegative(),
  learning_steps: z.number().int().nonnegative(),
  state: z.number().int().min(0).max(3),
  last_review: dateSchema.optional(),
});

export const reviewRecordSchema = z.object({
  questionId: z.string().min(1).max(240),
  due: dateSchema,
  card: cardSchema,
  updatedAt: dateSchema,
});
