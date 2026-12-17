import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("./env", () => ({ env: { BETTER_AUTH_SECRET: "x".repeat(32) } }));

const { LINK_TTL_MS, signLink, verifyLink } = await import("./signed-link");

const parse = (url: string) => new URLSearchParams(url.split("?")[1]);

describe("signed links", () => {
  const now = 1_800_000_000_000;
  const url = signLink("/api/export/overview", { locale: "fr" }, now);

  it("verifies within the hour", () => {
    expect(verifyLink("/api/export/overview", parse(url), now + LINK_TTL_MS - 1)).toBe(true);
  });
  it("expires after an hour", () => {
    expect(verifyLink("/api/export/overview", parse(url), now + LINK_TTL_MS + 1)).toBe(false);
  });
  it("refuses changed parameters, paths and signatures", () => {
    const q = parse(url);
    q.set("locale", "en");
    expect(verifyLink("/api/export/overview", q, now)).toBe(false);
    expect(verifyLink("/api/export/other", parse(url), now)).toBe(false);
    const bad = parse(url);
    bad.set("sig", "00");
    expect(verifyLink("/api/export/overview", bad, now)).toBe(false);
  });
  it("refuses an expiry set far in the future", () => {
    const late = signLink("/api/export/overview", { locale: "fr" }, now + 10 * LINK_TTL_MS);
    expect(verifyLink("/api/export/overview", parse(late), now)).toBe(false);
  });
});
