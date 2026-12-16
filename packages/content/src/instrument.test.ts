import { score, type Instrument as EngineInstrument } from "@quiz/engine";
import model from "../../../models/share-m0-0.1.0.json" with { type: "json" };
import { describe, expect, it } from "vitest";
import { CURRENT_INSTRUMENT, instrumentChecksum, publicItems } from "./index";

const items = CURRENT_INSTRUMENT.items;
const count = (pred: (i: (typeof items)[number]) => boolean) => items.filter(pred).length;

describe("current instrument", () => {
  it("has unique item ids", () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  });

  it("matches the plan: 54 interests, 6 scenarios, 2 values, 4 experience, 50 IPIP, 3 profile", () => {
    expect(count((i) => i.part === "interests")).toBe(54);
    expect(count((i) => i.part === "scenarios")).toBe(6);
    expect(count((i) => i.part === "values")).toBe(2);
    expect(count((i) => i.part === "experience")).toBe(4);
    expect(count((i) => i.part === "personality")).toBe(50);
    expect(count((i) => i.part === "profile")).toBe(3);
  });

  it("has 5 items per RIASEC type, 4 per program area and 3 per minor", () => {
    for (const k of ["R", "I", "A", "S", "E", "C"]) {
      expect(
        count((i) => i.part === "interests" && "riasec" in i.scale && i.scale.riasec === k),
      ).toBe(5);
    }
    for (const p of ["SE", "CSE", "RE"]) {
      expect(count((i) => i.part === "interests" && "area" in i.scale && i.scale.area === p)).toBe(
        4,
      );
    }
    for (const m of ["AI", "Cyber", "Robotics", "Cloud"]) {
      expect(
        count((i) => i.part === "interests" && "minor" in i.scale && i.scale.minor === m),
      ).toBe(3);
    }
  });

  it("has 10 IPIP items per trait", () => {
    for (const t of ["E", "A", "C", "N", "O"]) {
      expect(count((i) => i.part === "personality" && i.trait === t)).toBe(10);
    }
  });

  it("tags every program in at least three scenarios and in both value questions", () => {
    for (const p of ["SE", "CSE", "RE"] as const) {
      const scen = items.filter(
        (i) => i.part === "scenarios" && i.options.some((o) => o.tags.includes(p)),
      );
      const vals = items.filter(
        (i) => i.part === "values" && i.options.some((o) => o.tags.includes(p)),
      );
      expect(scen.length).toBeGreaterThanOrEqual(3);
      expect(vals.length).toBe(2);
    }
  });

  it("never sends hidden tags to the client", () => {
    const json = JSON.stringify(publicItems(CURRENT_INSTRUMENT, "fr"));
    expect(json).not.toMatch(/"tags"|"scale"|"trait"|"reverse"/);
  });

  it("has a stable checksum", () => {
    expect(instrumentChecksum(CURRENT_INSTRUMENT)).toMatch(/^[a-f0-9]{64}$/);
  });

  it("is accepted by the engine", () => {
    const res = score(
      CURRENT_INSTRUMENT as unknown as EngineInstrument,
      { answers: {}, activeMs: 0, seed: 1 },
      model as never,
    );
    expect(res.flags).toContain("incomplete");
  });
});
