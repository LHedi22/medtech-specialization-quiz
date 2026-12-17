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

test("a full sitting ends with the full report", async ({ page }) => {
  test.setTimeout(180_000);
  await start(page, "en");
  for (let i = 0; i < 140 && (await answerCurrent(page)); i++);
  await page.getByRole("button", { name: "See my results" }).click();
  await expect(page).toHaveURL(/\/en\/report$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Your engineering path" }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: /% of your fit points to/ })).toHaveCount(3);
  // A sitting this fast is flagged: the report says so and offers a retake.
  await expect(page.getByRole("note", { name: /came in very fast/ })).toBeVisible();
  for (const name of [
    "Your interest profile",
    "Your personality",
    "Your three paths",
    "Open your vision",
  ])
    await expect(page.getByRole("heading", { name })).toBeVisible();
  await expectAccessible(page);
  // The PDF downloads in either language, only with this browser's cookie.
  const pdf = await page.request.get("/api/report/pdf?locale=fr");
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  await expect(page.getByRole("link", { name: "Download PDF" })).toBeVisible();
  // Rating: one tap saves, and the choice shows as pressed.
  await page.getByRole("button", { name: "4 out of 5" }).click();
  await expect(page.getByRole("button", { name: "4 out of 5" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByText("Thank you. You can change your answer at any time.")).toBeVisible();
  // Sharing: CI creates the advisor "Amira Advisor"; locally it may not exist.
  const advisor = page.getByLabel("Advisor", { exact: true });
  if (await advisor.isVisible()) {
    await advisor.selectOption({ label: "Amira Advisor" });
    await page.getByRole("radio", { name: /Full report/ }).check();
    await page.getByRole("button", { name: "Share my report" }).click();
    await expect(page.getByText("Shared with")).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Stop sharing" }).click();
    await expect(page.getByText("Shared with")).toHaveCount(0);
  }
  // The attempt is closed: going back to the test, or the old results URL, shows the report.
  await page.goto("/en/test");
  await expect(page).toHaveURL(/\/en\/report$/);
  await page.goto("/en/test/done");
  await expect(page).toHaveURL(/\/en\/report$/);
  // A retake starts a fresh sitting without asking for the email again.
  await page.getByRole("button", { name: "Take it again" }).last().click();
  await expect(page).toHaveURL(/\/en\/test$/);
  await expect(page.getByText("Question 1 of 3")).toBeVisible();
});

test("swipe moves between questions on a touch screen", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "touch only");
  await start(page);
  await answerCurrent(page); // question 1 answered, now on question 2
  const swipe = (dx: number) =>
    page.locator("main #question").evaluate((el, dx) => {
      const box = el.closest("[class*=touch-pan-y]")!;
      const touch = (x: number) =>
        new Touch({ identifier: 1, target: box, clientX: x, clientY: 300 });
      box.dispatchEvent(new TouchEvent("touchstart", { touches: [touch(200)], bubbles: true }));
      box.dispatchEvent(
        new TouchEvent("touchend", { changedTouches: [touch(200 + dx)], bubbles: true }),
      );
    }, dx);
  await expect(page.getByText("Question 2 of 3")).toBeVisible();
  await swipe(120); // right: back
  await expect(page.getByText("Question 1 of 3")).toBeVisible();
  await swipe(-120); // left: next, since question 1 is answered
  await expect(page.getByText("Question 2 of 3")).toBeVisible();
  await swipe(-120); // question 2 is not answered: stays
  await expect(page.getByText("Question 2 of 3")).toBeVisible();
});

test("the report PDF needs the attempt cookie", async ({ request }) => {
  const res = await request.get("/api/report/pdf?locale=en");
  expect(res.status()).toBe(404);
});
