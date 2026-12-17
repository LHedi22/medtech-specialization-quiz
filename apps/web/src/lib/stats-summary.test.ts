import { describe, expect, it } from "vitest";
import { flows, type StatsRow, summarize, suppressCells, topOf, weekOf } from "./stats-summary";

const row = (top: "SE" | "CSE" | "RE", extra: Partial<StatsRow> = {}): StatsRow => ({
  status: "scored",
  activeMs: 16 * 60000,
  startedAt: new Date("2027-01-12T10:00:00Z"),
  shares: { SE: top === "SE" ? 60 : 20, CSE: top === "CSE" ? 60 : 20, RE: top === "RE" ? 60 : 20 },
  helpful: null,
  ...extra,
});

describe("suppressCells", () => {
  it("keeps groups of 5 or more", () => {
    expect(suppressCells({ SE: 5, CSE: 9, RE: 12 })).toEqual({ SE: 5, CSE: 9, RE: 12 });
  });
  it("hides a second group when only one would be hidden", () => {
    expect(suppressCells({ SE: 3, CSE: 9, RE: 12 })).toEqual({ SE: null, CSE: null, RE: 12 });
  });
  it("hides every small group", () => {
    expect(suppressCells({ SE: 1, CSE: 2, RE: 12 })).toEqual({ SE: null, CSE: null, RE: 12 });
  });
});

describe("summarize", () => {
  it("shows nothing about fewer than 5 students", () => {
    const s = summarize([row("SE"), row("CSE"), row("RE"), row("SE")]);
    expect(s.started).toBeNull();
    expect(s.finished).toBeNull();
    expect(s.meanShare).toBeNull();
    expect(s.topPick).toEqual({ SE: null, CSE: null, RE: null });
    expect(s.weekly).toEqual([{ week: "2027-01-11", started: null }]);
  });

  it("counts top picks, mean shares and expected demand", () => {
    const rows = [
      ...Array.from({ length: 6 }, () => row("SE")),
      ...Array.from({ length: 5 }, () => row("CSE")),
      ...Array.from({ length: 5 }, () => row("RE")),
      row("SE", { status: "in_progress", shares: null }),
    ];
    const s = summarize(rows);
    expect(s.started).toBe(17);
    expect(s.finished).toBe(16);
    expect(s.withResult).toBe(16);
    expect(s.completionRate).toBe(94);
    expect(s.medianMinutes).toBe(16);
    expect(s.topPick).toEqual({ SE: 6, CSE: 5, RE: 5 });
    expect(s.meanShare).toEqual({ SE: 35, CSE: 33, RE: 33 });
    expect(s.expectedDemand).toEqual({ SE: 6, CSE: 5, RE: 5 });
  });

  it("averages ratings only from 5 or more", () => {
    const rows = Array.from({ length: 6 }, (_, i) => row("SE", { helpful: i < 4 ? 4 : null }));
    expect(summarize(rows).helpful).toBeNull();
    rows[4]!.helpful = 5;
    expect(summarize(rows).helpful).toEqual({ mean: 4.2, n: 5 });
  });
});

it("weeks start on Monday", () => {
  expect(weekOf(new Date("2027-01-17T23:00:00Z"))).toBe("2027-01-11");
  expect(weekOf(new Date("2027-01-18T00:00:00Z"))).toBe("2027-01-18");
});

describe("flows", () => {
  it("hides everything under 5 matched students", () => {
    const f = flows([{ recommended: "SE", chosen: "SE" }]);
    expect(f.matched).toBeNull();
    expect(f.agreement).toBeNull();
    expect(f.cells.SE.SE).toBeNull();
  });
  it("shows agreement once both groups have 5 or more", () => {
    const pairs = [
      ...Array.from({ length: 9 }, () => ({ recommended: "SE" as const, chosen: "SE" as const })),
      ...Array.from({ length: 6 }, () => ({ recommended: "RE" as const, chosen: "SE" as const })),
    ];
    expect(flows(pairs).agreement).toBe(60);
  });
  it("shows only cells of 5 or more", () => {
    const pairs = [
      ...Array.from({ length: 6 }, () => ({ recommended: "SE" as const, chosen: "SE" as const })),
      ...Array.from({ length: 2 }, () => ({ recommended: "SE" as const, chosen: "RE" as const })),
      ...Array.from({ length: 5 }, () => ({ recommended: "CSE" as const, chosen: "CSE" as const })),
    ];
    const f = flows(pairs);
    expect(f.matched).toBe(13);
    // Only 2 chose differently: a percentage would reveal that small group.
    expect(f.agreement).toBeNull();
    expect(f.cells.SE).toEqual({ SE: 6, CSE: null, RE: null });
    expect(f.cells.CSE.CSE).toBe(5);
  });
});

it("topOf picks the largest share", () => {
  expect(topOf({ SE: 20, CSE: 50, RE: 30 })).toBe("CSE");
  expect(topOf(null)).toBeNull();
});
