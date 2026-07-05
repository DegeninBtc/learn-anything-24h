import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("progress persists after reload", async ({ page }) => {
  await page.goto("/journey");
  const firstSession = page.locator(".journey-session").filter({ hasText: "按因果链重读作者经历" });
  const checkbox = firstSession.getByRole("checkbox");
  await checkbox.check();
  await page.reload();
  await expect(checkbox).toBeChecked();
  await expect(page.getByText("1 / 21 会话")).toBeVisible();
});

test("mobile navigation reaches the interactive quiz", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "mobile-only check");
  await page.goto("/dashboard");
  await expect(page.getByRole("button", { name: "打开学习导航" })).toBeVisible();
  await page.getByRole("button", { name: "打开学习导航" }).click();
  await page.getByRole("menuitem", { name: /测验与复习/ }).click();
  await expect(page).toHaveURL(/\/quiz$/);
  await expect(page.getByRole("heading", { name: "先回答，再看参考答案" })).toBeVisible();
  const metrics = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    mainWidth: document.querySelector("main")?.getBoundingClientRect().width,
  }));
  expect(metrics.mainWidth).toBeGreaterThan(300);
  expect(metrics.scrollWidth).toBe(metrics.clientWidth);
});

test("quiz self-rating persists and schedules a review", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "desktop interaction check");
  await page.goto("/quiz");
  await page.getByRole("textbox", { name: "我的答案" }).fill("它借弓道说明充分训练后怎样放下对结果的强行控制。");
  await page.getByRole("button", { name: "查看参考答案并自评" }).click();
  await page.getByRole("button", { name: /基本掌握/ }).click();
  await expect(page.getByText(/已记录，下次复习/)).toBeVisible();
  await page.reload();
  await expect(page.getByText("上次自评：基本掌握")).toBeVisible();
  await expect(page.getByText("最近答题记录", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "撤销评分" }).click();
  await expect(page.getByText("完成一道测验后，这里会保留答题历史")).toBeVisible();
});

test("learning maps keep readable SVG labels", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "desktop diagram check");
  await page.goto("/module/module-04");
  await expect(page.locator(".mermaid-card")).toHaveCount(2);
  await expect(page.locator(".mermaid-card svg")).toHaveCount(2);
  await expect(page.locator(".mermaid-card").filter({ hasText: "箭术与禅心" })).toBeVisible();
  await page.getByText("全部资料", { exact: true }).click();
  await expect(page.locator(".mermaid-card")).toHaveCount(5);
  await expect(page.locator(".mermaid-card svg")).toHaveCount(5);
});

test("notes autosave and survive reload", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "desktop persistence check");
  await page.goto("/practice");
  const note = page.getByRole("textbox", { name: "三句话读懂全书学习笔记" });
  await note.fill("先讲动作，再讲它训练的心态。");
  await note.blur();
  const practiceCard = page.locator(".practice-card").filter({ hasText: "三句话读懂全书" });
  await expect(practiceCard.getByText("已自动保存", { exact: true })).toBeVisible();
  await page.reload();
  await expect(note).toHaveValue("先讲动作，再讲它训练的心态。");
});

test("recommended exercise link opens and highlights the exact practice", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "desktop practice routing check");
  await page.goto("/practice?exercise=%E7%AB%A0%E8%8A%82%E6%95%85%E4%BA%8B%E7%BA%BF%E5%A4%8D%E8%BF%B0");
  const recommended = page.locator("#exercise-2");
  await expect(recommended).toContainText("章节故事线复述");
  await expect(recommended).toContainText("今日推荐");
  await expect(recommended).toHaveClass(/is-recommended/);
});

test("backup restore previews and imports records", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "desktop data restore check");
  await page.goto("/dashboard");
  const backup = {
    version: 1,
    exportedAt: "2026-07-03T00:00:00.000Z",
    completion: {
      "module:module-01": {
        id: "module:module-01",
        completed: true,
        updatedAt: "2026-07-03T00:00:00.000Z",
      },
    },
    notes: {},
    attempts: [],
    reviewCards: {},
  };
  await page.locator('input[type="file"]').setInputFiles({
    name: "learning-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(page.getByRole("dialog", { name: "恢复学习记录" })).toContainText("完成记录");
  await page.getByRole("radio", { name: "覆盖：先清空当前记录" }).check();
  await page.getByRole("button", { name: "覆盖恢复" }).click();
  await page.goto("/module/module-01");
  await expect(page.getByRole("checkbox", { name: "本模块已完成" })).toBeChecked();
});

test("search highlights matches and opens the exact document", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "desktop search navigation check");
  await page.goto("/search?q=%E6%97%A0%E6%88%91");
  const conceptResult = page.locator('[data-result-id="concept:无我"]');
  await expect(conceptResult.locator("mark")).toContainText("无我");
  await conceptResult.getByRole("button", { name: "打开位置" }).click();
  await expect(page).toHaveURL(/module-03#doc-/);
  const targetHash = new URL(page.url()).hash;
  await expect(page.locator(targetHash)).toBeVisible();
});

test("Chinese full-text search returns the core concept", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "desktop search check");
  await page.goto("/search");
  await page.getByRole("searchbox", { name: "搜索学习内容" }).fill("无我");
  await page.getByRole("button", { name: /搜索/ }).click();
  await expect(page).toHaveURL(/q=%E6%97%A0%E6%88%91/);
  await expect(page.locator('[data-result-id="concept:无我"]')).toBeVisible();
});

test("core pages have no serious automated accessibility violations", async ({ page }) => {
  const paths = ["/dashboard", "/journey", "/practice", "/quiz", "/mastery", "/output", "/concepts"];
  for (const path of paths) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact));
    expect(serious, `${path} contains serious accessibility violations`).toEqual([]);
  }
});

test("new S2 learning surfaces are available", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "desktop product surface check");
  await page.goto("/concepts");
  await expect(page.getByRole("heading", { name: "每个概念都不是一座孤岛" })).toBeVisible();
  await expect(page.locator(".concept-map-card svg")).toBeVisible();

  await page.goto("/flashcards");
  await expect(page.getByText("23 张中文闪卡已经过人工重写")).toBeVisible();
  await page.getByRole("button", { name: "显示答案" }).click();
  await expect(page.getByText("参考要点", { exact: true })).toBeVisible();

  await page.goto("/output");
  await expect(page.getByRole("heading", { name: "把理解压缩成可以讲给别人听的作品" })).toBeVisible();
  await page.getByLabel("一句话主旨").fill("技艺要经过训练，也要放下对结果的强迫。");
  await expect(page.getByLabel("一页分享稿预览").getByText("技艺要经过训练，也要放下对结果的强迫。")).toBeVisible();
});

test("output draft autosaves and survives reload", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "desktop output persistence check");
  await page.goto("/output");
  const thesis = page.getByLabel("一句话主旨");
  await thesis.fill("自动保存应当保护这句尚未完成的学习主旨。");
  await expect(page.getByText("等待自动保存", { exact: true })).toBeVisible();
  await expect(page.getByText("已自动保存", { exact: true })).toBeVisible();
  await page.reload();
  await expect(thesis).toHaveValue("自动保存应当保护这句尚未完成的学习主旨。");
});

test("mobile output workbench switches between edit and preview", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "mobile-only output check");
  await page.goto("/output");
  const preview = page.getByLabel("一页分享稿预览");
  await expect(preview).toBeHidden();
  await page.locator(".output-view-toggle").getByText("预览", { exact: true }).click();
  await expect(preview).toBeVisible();
  await expect(page.locator(".output-editor")).toBeHidden();
});
