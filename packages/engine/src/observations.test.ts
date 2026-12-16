import { describe, expect, it } from "vitest";
import { collectObservations, mean, NEUTRAL } from "./observations";
import { FIXTURE } from "./test-fixtures";

describe("collectObservations", () => {
  it("maps tri answers to 0, 50, 100 and routes them to the right scale", () => {
    const o = collectObservations(FIXTURE, { R1: 0, R2: 2, SE1: 1, AI: 2 });
    expect(o.features.R).toEqual([0, 100]);
    expect(o.features.area_SE).toEqual([50]);
    expect(o.minors.AI).toEqual([100]);
    expect(o.engineering).toEqual([0, 100, 50]);
  });

  it("scores pick-one scenarios per program tag", () => {
    const o = collectObservations(FIXTURE, { s1: "b" });
    expect(o.features.scen_SE).toEqual([0]);
    expect(o.features.scen_CSE).toEqual([100]);
    expect(o.features.scen_RE).toEqual([0]);
  });

  it("maps 1-5 ratings onto 0-100", () => {
    const o = collectObservations(FIXTURE, { s2: { a: 1, b: 3, c: 5 } });
    expect(o.features.scen_SE).toEqual([0]);
    expect(o.features.scen_CSE).toEqual([50]);
    expect(o.features.scen_RE).toEqual([100]);
  });

  it("gives 100 to a program's value when one of its options is in the top two", () => {
    const o = collectObservations(FIXTURE, { v1: ["c", "d"] });
    expect(o.features.val_RE).toEqual([100]);
    expect(o.features.val_SE).toEqual([0]);
  });

  it("flips reverse-keyed personality items", () => {
    const o = collectObservations(FIXTURE, { b1: 5, b2: 1 });
    expect(o.personality.C).toEqual([100, 100]);
  });

  it("ignores invalid, unknown and unscored answers", () => {
    const o = collectObservations(FIXTURE, {
      R1: 7,
      s1: "zzz",
      s2: [],
      v1: "a",
      b1: 0,
      x1: ["a"],
      nope: 2,
    });
    expect(o.features.R).toEqual([]);
    expect(o.features.scen_SE).toEqual([]);
    expect(o.features.val_SE).toEqual([]);
    expect(o.personality.C).toEqual([]);
  });

  it("uses the neutral midpoint for an empty scale", () => {
    expect(mean([])).toBe(NEUTRAL);
    expect(mean([0, 100])).toBe(50);
  });
});
