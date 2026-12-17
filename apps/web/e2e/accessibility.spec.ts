import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoHorizontalScroll } from "./a11y";

test("the pilot banner shows in both languages", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByRole("complementary", { name: "About this pilot" })).toBeVisible();
  await page.goto("/fr/start");
  await expect(page.getByRole("complementary", { name: "À propos de ce pilote" })).toBeVisible();
});

test("the skip link is the first stop and jumps to the content", async ({ page }) => {
  await page.goto("/en");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test("every focused control shows a visible focus ring", async ({ page }) => {
  await page.goto("/en/start");
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return "none";
      const s = getComputedStyle(el);
      return s.outlineStyle === "none" || s.outlineWidth === "0px" ? "none" : s.outlineStyle;
    });
    expect(outline).not.toBe("none");
  }
});

test("pages still work at 200% text size", async ({ page }) => {
  await page.goto("/en/start");
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await expect(page.getByRole("button", { name: /questionnaire/ })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("the 404 page is accessible", async ({ page }) => {
  await page.goto("/fr/does-not-exist");
  await expectNoHorizontalScroll(page);
  await expectAccessible(page);
});

test("the follow-up page is accessible", async ({ page }) => {
  test.skip(!process.env.DATABASE_URL, "needs a database");
  await page.goto("/en/followup/not-a-real-token-0000000000");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoHorizontalScroll(page);
  await expectAccessible(page);
});
