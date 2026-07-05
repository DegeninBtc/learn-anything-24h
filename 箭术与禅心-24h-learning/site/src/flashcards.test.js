import { describe, expect, it } from "vitest";
import { flashcards } from "./flashcards.js";

describe("curated flashcards", () => {
  it("provides 23 unique Chinese learning cards", () => {
    expect(flashcards).toHaveLength(23);
    expect(new Set(flashcards.map((card) => card.id)).size).toBe(23);
    expect(flashcards.every((card) => card.front && card.back && card.skill)).toBe(true);
    expect(flashcards.some((card) => card.skill === "反误读")).toBe(true);
    expect(flashcards.some((card) => card.skill === "证据引用")).toBe(true);
  });
});
