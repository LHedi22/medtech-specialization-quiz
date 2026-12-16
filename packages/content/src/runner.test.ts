import { describe, expect, it } from "vitest";
import { CURRENT_INSTRUMENT, isValidAnswer, runnerView, testPlan } from "./index";

const item = (id: string) => CURRENT_INSTRUMENT.items.find((i) => i.id === id)!;

describe("testPlan", () => {
  it("contains every item once and keeps parts in order", () => {
    const plan = testPlan(CURRENT_INSTRUMENT, 42);
    expect(plan).toHaveLength(CURRENT_INSTRUMENT.items.length);
    expect(new Set(plan.map((i) => i.id)).size).toBe(plan.length);
    const partOrder = CURRENT_INSTRUMENT.parts.map((p) => p.id);
    const seen = plan.map((i) => partOrder.indexOf(i.part));
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
  });

  it("is stable for a seed and differs between seeds", () => {
    const ids = (s: number) => testPlan(CURRENT_INSTRUMENT, s).map((i) => i.id);
    expect(ids(7)).toEqual(ids(7));
    expect(ids(7)).not.toEqual(ids(8));
  });

  it("keeps profile questions first and in their written order", () => {
    const profile = CURRENT_INSTRUMENT.items.filter((i) => i.part === "profile").map((i) => i.id);
    expect(
      testPlan(CURRENT_INSTRUMENT, 3)
        .slice(0, profile.length)
        .map((i) => i.id),
    ).toEqual(profile);
  });
});

describe("isValidAnswer", () => {
  it("checks each format", () => {
    expect(isValidAnswer(item("i.R1"), 2)).toBe(true);
    expect(isValidAnswer(item("i.R1"), 3)).toBe(false);
    expect(isValidAnswer(item("b.01"), 5)).toBe(true);
    expect(isValidAnswer(item("b.01"), 2.5)).toBe(false);
    expect(isValidAnswer(item("p.leaning"), "SE")).toBe(true);
    expect(isValidAnswer(item("p.leaning"), "XX")).toBe(false);
    expect(isValidAnswer(item("v.job"), ["a", "b"])).toBe(true);
    expect(isValidAnswer(item("v.job"), ["a", "a"])).toBe(false);
    expect(isValidAnswer(item("v.job"), ["a"])).toBe(false);
    expect(isValidAnswer(item("x.done"), [])).toBe(true);
    expect(isValidAnswer(item("x.done"), ["a", "zz"])).toBe(false);
    expect(isValidAnswer(item("s.startup"), { a: 1, b: 5, c: 3 })).toBe(false); // missing options
  });

  it("requires every option of a rate set", () => {
    const rs = item("s.startup");
    const ids = "options" in rs && rs.options ? rs.options.map((o) => o.id) : [];
    const full = Object.fromEntries(ids.map((id) => [id, 3]));
    expect(isValidAnswer(rs, full)).toBe(true);
    expect(isValidAnswer(rs, { ...full, [ids[0]!]: 6 })).toBe(false);
  });
});

describe("runnerView", () => {
  it("sends text in one language and never the scoring keys", () => {
    const view = runnerView(CURRENT_INSTRUMENT, 1, "fr");
    const json = JSON.stringify(view);
    for (const secret of ['"tags"', '"scale"', '"trait"', '"reverse"', '"riasec"', "draftNote"]) {
      expect(json).not.toContain(secret);
    }
    expect(view.items).toHaveLength(CURRENT_INSTRUMENT.items.length);
    expect(view.parts.reduce((a, p) => a + p.count, 0)).toBe(view.items.length);
    expect(view.scales.tri).toEqual(["Je n’aime pas", "Je ne sais pas", "J’aime"]);
    expect(view.items.find((i) => i.id === "p.certainty")?.anchors).toHaveLength(2);
  });
});
