import type { ErrorEvent } from "@sentry/nextjs";
import { expect, it } from "vitest";
import { scrub } from "./sentry-options";

it("strips personal data before an event leaves the app", () => {
  const event = scrub({
    type: undefined,
    message: "no attempt for ali@medtech.tn",
    user: { email: "ali@medtech.tn", ip_address: "1.2.3.4" },
    extra: { answers: [1, 2] },
    request: {
      method: "POST",
      url: "https://x.app/en/test?token=abc",
      cookies: { quiz_attempt: "secret" },
      headers: { cookie: "quiz_attempt=secret" },
      data: { email: "ali@medtech.tn" },
    },
    exception: { values: [{ type: "Error", value: "bad email sara@gmail.com" }] },
    breadcrumbs: [
      { category: "console", message: "ali@medtech.tn" },
      { category: "fetch", message: "POST /en/start", data: { body: "x" } },
    ],
  } as ErrorEvent);
  expect(event.user).toBeUndefined();
  expect(event.extra).toBeUndefined();
  expect(event.request).toEqual({ method: "POST", url: "https://x.app/en/test" });
  expect(event.message).toBe("no attempt for [email]");
  expect(event.exception?.values?.[0]?.value).toBe("bad email [email]");
  expect(event.breadcrumbs).toEqual([
    { category: "fetch", message: "POST /en/start", data: undefined },
  ]);
});

it("never sends the follow-up link's secret token", () => {
  const event = scrub({
    type: undefined,
    transaction: "/fr/followup/AbC123secret",
    request: { method: "GET", url: "https://x.app/fr/followup/AbC123secret?x=1" },
  } as ErrorEvent);
  expect(event.request?.url).toBe("https://x.app/fr/followup/[token]");
  expect(event.transaction).toBe("/fr/followup/[token]");
});
