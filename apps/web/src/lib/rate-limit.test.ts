import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

describe("allow (in-memory)", async () => {
  const { allow } = await import("./rate-limit");
  const rule = { name: "t", limit: 3, windowSec: 60 };

  it("lets the first N through, then blocks until the window ends", async () => {
    const t0 = 1_800_000_000_000;
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await allow(rule, "a", t0));
    expect(results).toEqual([true, true, true, false, false]);
    expect(await allow(rule, "a", t0 + 61_000)).toBe(true);
  });

  it("counts subjects separately", async () => {
    const t0 = 1_900_000_000_000;
    for (let i = 0; i < 3; i++) await allow(rule, "b", t0);
    expect(await allow(rule, "b", t0)).toBe(false);
    expect(await allow(rule, "c", t0)).toBe(true);
  });
});
