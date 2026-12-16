import { expect, type Page, test } from "@playwright/test";
import { expectAccessible, expectNoHorizontalScroll } from "./a11y";

test.skip(!process.env.DATABASE_URL, "needs a database");

async function start(page: Page, locale = "en") {
  await page.goto(`/${locale}/start`);
  await page.getByRole("textbox").fill(`runner-${Date.now()}@example.com`);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /questionnaire/ }).click();
  await expect(page).toHaveURL(new RegExp(`/${locale}/test$`));
}

/** Answers whatever question is on screen. Returns false once the finish screen shows. */
async function answerCurrent(page: Page): Promise<boolean> {
  const main = page.locator("main");
  if (await main.getByRole("heading", { name: "That was the last question" }).isVisible()) {
    return false;
  }
  const title = await main.locator("#question").textContent();
  const groups = main.getByRole("radiogroup");
  const checkboxes = main.getByRole("checkbox");
  const groupCount = await groups.count();
  if (groupCount > 1) {
    for (let g = 0; g < groupCount; g++) await groups.nth(g).getByRole("radio").nth(3).click();
  } else if (groupCount === 1) {
    await page.keyboard.press("2"); // keyboard answers and moves on by itself
  } else if ((await checkboxes.count()) > 0) {
    await checkboxes.nth(0).click();
    await checkboxes.nth(1).click();
  }
  const next = main.getByRole("button", { name: "Next" });
  if (groupCount !== 1 && (await next.isEnabled())) await next.click();
  await expect(main.locator("#question")).not.toHaveText(title ?? "");
  return true;
}

test("question screens are accessible and fit a phone", async ({ page }) => {
  await start(page);
  await expect(page.getByRole("progressbar")).toBeVisible();
  await expectNoHorizontalScroll(page);
  await expectAccessible(page);
});

test("back changes an answer, and progress survives a reload", async ({ page }) => {
  await start(page);
  for (let i = 0; i < 4; i++) await answerCurrent(page);
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(1);
  await page.getByRole("button", { name: "Next" }).click();
  // Force-save, then reload: we land on the first unanswered question.
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  const current = await page.locator("#question").textContent();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.locator("#question")).toHaveText(current ?? "");
});

test("a full sitting ends with program percentages", async ({ page }) => {
  test.setTimeout(180_000);
  await start(page, "en");
  for (let i = 0; i < 140 && (await answerCurrent(page)); i++);
  await page.getByRole("button", { name: "See my results" }).click();
  await expect(page).toHaveURL(/\/en\/test\/done$/);
  await expect(page.getByText(/%$/)).toHaveCount(3);
  await expectAccessible(page);
  // The attempt is closed: going back to the test shows the results again.
  await page.goto("/en/test");
  await expect(page).toHaveURL(/\/en\/test\/done$/);
});
