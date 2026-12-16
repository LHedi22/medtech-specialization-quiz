import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoHorizontalScroll } from "./a11y";

test("root redirects to a locale", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/(en|fr)$/);
});

for (const locale of ["en", "fr"] as const) {
  test(`landing (${locale}) renders, is accessible and fits the screen`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /questionnaire/i }).first()).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);
  });
}

test("language switch keeps the current page", async ({ page }) => {
  await page.goto("/en/start");
  await page
    .getByRole("navigation", { name: "Language" })
    .getByRole("link", { name: "fr" })
    .click();
  await expect(page).toHaveURL(/\/fr\/start$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Où devons-nous");
});

test("start button leads to the email step, with no sign-in", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("link", { name: "Start the questionnaire" }).first().click();
  await expect(page).toHaveURL(/\/en\/start$/);
});
