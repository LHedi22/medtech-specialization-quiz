import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoHorizontalScroll } from "./a11y";

test("start page is accessible and asks only for an email", async ({ page }) => {
  await page.goto("/en/start");
  await expect(page.getByLabel("Your email address")).toBeVisible();
  await expect(page.getByLabel(/password|code/i)).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await expectAccessible(page);
});

test("a malformed email is refused", async ({ page }) => {
  await page.goto("/en/start");
  await page.getByLabel("Your email address").fill("amira@");
  await page.getByRole("checkbox").check();
  // Skip the browser's own check so the server's validation is what we exercise.
  await page.locator("form").evaluate((f) => f.setAttribute("novalidate", ""));
  await page.getByRole("button", { name: "Start the questionnaire" }).click();
  await expect(page.getByText("Please enter a valid email address.")).toBeVisible();
  await expect(page).toHaveURL(/\/en\/start$/);
});

test("the test page sends visitors without an attempt to the start page", async ({ page }) => {
  await page.goto("/en/test");
  await expect(page).toHaveURL(/\/en\/start$/);
});

test("any email starts the questionnaire without signing in", async ({ page, context }) => {
  test.skip(!process.env.DATABASE_URL, "needs a database");
  await page.goto("/fr/start");
  await page.getByLabel("Votre adresse e-mail").fill("Amira.Test@Gmail.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("switch", { name: /améliorer/ }).click();
  await expect(page.getByRole("switch", { name: /améliorer/ })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await page.getByRole("button", { name: "Commencer le questionnaire" }).click();
  await expect(page).toHaveURL(/\/fr\/test$/);

  const cookie = (await context.cookies()).find((c) => c.name === "quiz_attempt");
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe("Lax");

  // A tampered cookie unlocks nothing.
  await context.addCookies([{ ...cookie!, value: `${cookie!.value.split(".")[0]}.forged` }]);
  await page.goto("/fr/test");
  await expect(page).toHaveURL(/\/fr\/start$/);
});

test("coming back to the start page continues the open attempt", async ({ page }) => {
  test.skip(!process.env.DATABASE_URL, "needs a database");
  const email = `resume-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.test`;
  await page.goto("/en/start");
  await page.getByLabel("Your email address").fill(email);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start the questionnaire" }).click();
  await expect(page).toHaveURL(/\/en\/test$/);
  await page.getByRole("radio").first().click();
  await expect(page.getByText(/Question 2 of/)).toBeVisible();

  // The phone's back gesture lands on the start page: it offers to continue.
  await page.goto("/en/start");
  await expect(page.getByRole("link", { name: "Continue where you left off" })).toBeVisible();
  // Typing the same email again continues too, instead of starting an empty attempt.
  await page.getByLabel("Your email address").fill(email);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start the questionnaire" }).click();
  await expect(page).toHaveURL(/\/en\/test$/);
  await expect(page.getByText(/Question 2 of/)).toBeVisible();
});
