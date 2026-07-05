import { describe, expect, it } from "vitest";
import { searchLearningContent } from "./searchIndex.js";

describe("learning search", () => {
  it("ranks the exact concept first and creates a focused snippet", async () => {
    const results = await searchLearningContent("无我");
    expect(results[0]).toMatchObject({
      title: "无我",
      type: "核心概念",
      moduleId: "module-03",
    });
    expect(results[0].snippet).toContain("放下");
    expect(results[0].path).toContain("#doc-");
  });
});
