import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoHorizontalScroll } from "./a11y";

test("staff sign-in page is accessible", async ({ page }) => {
  await page.goto("/en/staff/sign-in");
  await expect(page.getByLabel("University email")).toBeVisible();
  await expectNoHorizontalScroll(page);
  await expectAccessible(page);
});

test("non-university email is refused before sending a code", async ({ page }) => {
  test.skip(process.env.ALLOWED_EMAIL_DOMAIN === "*", "all domains allowed");
  await page.goto("/en/staff/sign-in");
  await page.getByLabel("University email").fill("someone@gmail.com");
  await page.getByRole("button", { name: "Send me a code" }).click();
  await expect(page.getByText("Please use your SMU university email.")).toBeVisible();
});

test("a shared report needs a staff sign-in", async ({ page }) => {
  await page.goto("/en/staff/reports/00000000-0000-4000-8000-000000000000");
  await expect(page).toHaveURL(/\/en\/staff\/sign-in$/);
});
