import { expect, test } from "@playwright/test";

test("pages send the security headers", async ({ request }) => {
  const res = await request.get("/en");
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["content-security-policy"]).toContain("object-src 'none'");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["x-powered-by"]).toBeUndefined();
});

test("the policy blocks nothing the app needs", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text());
  });
  for (const path of ["/en", "/fr/start", "/en/staff/sign-in"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(violations).toEqual([]);
});

// Role x route: what each kind of visitor can reach without the right identity.
test.describe("access by role", () => {
  test("a visitor with no cookie cannot reach the test, the report or its PDF", async ({
    page,
    request,
  }) => {
    await page.goto("/en/test");
    await expect(page).toHaveURL(/\/en\/start$/);
    await page.goto("/en/report");
    await expect(page).toHaveURL(/\/en\/start$/);
    expect((await request.get("/api/report/pdf")).status()).toBe(404);
  });

  test("a forged attempt cookie is ignored", async ({ page, context, baseURL }) => {
    await context.addCookies([
      {
        name: "quiz_attempt",
        value: "00000000-0000-4000-8000-000000000000.forged",
        url: baseURL!,
      },
    ]);
    await page.goto("/en/report");
    await expect(page).toHaveURL(/\/en\/start$/);
  });

  test("staff pages need a staff session", async ({ page }) => {
    for (const path of ["/en/staff", "/en/staff/overview", "/en/staff/import", "/fr/staff/audit"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/(en|fr)\/staff\/sign-in$/);
    }
  });
});

test("the overview export needs a valid signed link", async ({ request }) => {
  expect((await request.get("/api/export/overview?locale=en")).status()).toBe(403);
  const exp = Date.now() + 30 * 60 * 1000;
  const forged = await request.get(
    `/api/export/overview?exp=${exp}&locale=en&sig=${"0".repeat(64)}`,
  );
  expect(forged.status()).toBe(403);
});

test("cron jobs refuse calls without the cron secret", async ({ request }) => {
  for (const job of ["retention", "followup"]) {
    expect((await request.get(`/api/cron/${job}`)).status()).toBe(401);
    const forged = await request.get(`/api/cron/${job}`, {
      headers: { authorization: "Bearer not-the-secret-at-all" },
    });
    expect(forged.status()).toBe(401);
  }
});

test("a follow-up link with an unknown token says so", async ({ page }) => {
  await page.goto("/en/followup/this-token-does-not-exist-anywhere-123");
  await expect(page.getByText("This link is not valid.")).toBeVisible();
});
