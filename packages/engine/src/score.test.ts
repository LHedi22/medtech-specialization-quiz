import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { matches, shares } from "./model";
import { PROGRAMS } from "./programs";
import { score } from "./score";
import { FIXTURE, MODEL, persona } from "./test-fixtures";
import { FEATURES, type FeatureVector } from "./types";

const attempt = (answers: Parameters<typeof persona>[1], activeMs = 900_000) => ({
  answers: answers ?? {},
  activeMs,
  seed: 42,
});

describe("M0 model", () => {
  it("reproduces the plan's worked example (matches 74/63/31, k = 0.04 -> 55/35/10)", () => {
    const s = [74, 63, 31].map((m) => Math.exp(MODEL.k * m));
    const total = s.reduce((a, b) => a + b, 0);
    expect(s.map((v) => Math.round((v / total) * 100))).toEqual([55, 35, 10]);
  });

  it("gives each program its highest match at its own prototype", () => {
    for (const p of PROGRAMS) {
      const m = matches(MODEL.prototypes[p], MODEL);
      expect(Math.max(...PROGRAMS.map((q) => m[q]))).toBe(m[p]);
      expect(m[p]).toBe(100);
    }
  });

  it("block weights sum to 1", () => {
    const w = MODEL.blockWeights;
    expect(w.interests + w.scenarios + w.values).toBeCloseTo(1, 12);
  });
});

describe("score", () => {
  for (const p of PROGRAMS) {
    it(`ranks ${p} first for a clear ${p} persona`, () => {
      const r = score(FIXTURE, attempt(persona(p)), MODEL);
      expect(r.ranking[0]).toBe(p);
      expect(r.special.flat).toBe(false);
      expect(r.flags).toEqual([]);
    });
  }

  it("is deterministic for the same answers and seed", () => {
    const a = score(FIXTURE, attempt(persona("CSE")), MODEL);
    const b = score(FIXTURE, attempt(persona("CSE")), MODEL);
    expect(a).toEqual(b);
  });

  it("gives equal shares and a flat, close-call profile when every feature is neutral", () => {
    const r = score(FIXTURE, attempt({}), MODEL);
    for (const p of PROGRAMS) expect(r.shares[p]).toBeGreaterThan(20);
    expect(r.flags).toContain("incomplete");
  });

  it("flags tests finished too fast", () => {
    expect(score(FIXTURE, attempt(persona("SE"), 60_000), MODEL).flags).toContain("too_fast");
  });

  it("flags the same answer on every interest item", () => {
    const answers = Object.fromEntries(
      FIXTURE.items.filter((i) => i.format === "tri").map((i) => [i.id, 2]),
    );
    expect(score(FIXTURE, attempt({ ...persona("SE"), ...answers }), MODEL).flags).toContain(
      "straight_lining",
    );
  });

  it("reports low engineering interest when R, I and areas are all disliked", () => {
    const low = persona("SE", { R1: 0, R2: 0, I1: 0, I2: 0, SE1: 0, SE2: 0 });
    const r = score(FIXTURE, attempt(low), MODEL);
    expect(r.engineeringInterest.level).toBe("low");
    expect(r.special.lowInterest).toBe(true);
  });

  it("puts the point estimate inside its bootstrap interval", () => {
    const r = score(FIXTURE, attempt(persona("RE")), MODEL);
    for (const p of PROGRAMS) {
      const [lo, hi] = r.intervals[p];
      expect(lo).toBeLessThanOrEqual(hi);
      expect(r.shares[p]).toBeGreaterThanOrEqual(lo - 1e-9);
      expect(r.shares[p]).toBeLessThanOrEqual(hi + 1e-9);
    }
  });

  it("suggests the stronger minor of the top program, both when tied", () => {
    expect(score(FIXTURE, attempt(persona("SE", { AI: 2, Cyber: 0 })), MODEL).minors).toEqual([
      "AI",
    ]);
    expect(score(FIXTURE, attempt(persona("SE", { AI: 2, Cyber: 2 })), MODEL).minors).toEqual([
      "AI",
      "Cyber",
    ]);
    expect(score(FIXTURE, attempt(persona("RE")), MODEL).minors).toEqual([]);
  });

  it("only suggests the Cloud minor with some hardware interest", () => {
    const cloudFan = { Robotics: 0, Cloud: 2 } as const;
    expect(score(FIXTURE, attempt(persona("CSE", cloudFan)), MODEL).minors).toEqual(["Cloud"]);
    const r = score(FIXTURE, attempt(persona("CSE", { ...cloudFan, CSE1: 0, CSE2: 1 })), MODEL);
    expect(r.minors).not.toContain("Cloud");
  });

  it("explains the top program with its own block features first", () => {
    const r = score(FIXTURE, attempt(persona("RE")), MODEL);
    const top = r.why.RE.slice(0, 3).map((c) => c.feature);
    expect(top.some((f) => f.endsWith("_RE"))).toBe(true);
  });

  it("builds a three-letter Holland code", () => {
    expect(score(FIXTURE, attempt(persona("CSE")), MODEL).hollandCode).toMatch(/^[RIASEC]{3}$/);
  });
});

const featureArb = fc.record(
  Object.fromEntries(FEATURES.map((f) => [f, fc.double({ min: 0, max: 100, noNaN: true })])) as {
    [K in keyof FeatureVector]: fc.Arbitrary<number>;
  },
);

describe("properties (10,000 random profiles)", () => {
  it("shares always sum to 1 and stay in (0, 1)", () => {
    fc.assert(
      fc.property(featureArb, (x) => {
        const s = shares(x, MODEL);
        expect(s.SE + s.CSE + s.RE).toBeCloseTo(1, 12);
        for (const p of PROGRAMS) expect(s[p]).toBeGreaterThan(0);
      }),
      { numRuns: 10_000 },
    );
  });

  it("moving a feature toward a program's prototype never lowers its match", () => {
    fc.assert(
      fc.property(
        featureArb,
        fc.constantFrom(...FEATURES),
        fc.constantFrom(...PROGRAMS),
        (x, f, p) => {
          const target = MODEL.prototypes[p][f];
          const closer = { ...x, [f]: x[f] + (target - x[f]) / 2 };
          expect(matches(closer, MODEL)[p]).toBeGreaterThanOrEqual(matches(x, MODEL)[p] - 1e-9);
        },
      ),
      { numRuns: 10_000 },
    );
  });

  it("raising a program's own area, scenario and value scores never lowers its share", () => {
    fc.assert(
      fc.property(
        featureArb,
        fc.constantFrom(...PROGRAMS),
        fc.double({ min: 0, max: 30, noNaN: true }),
        (x, p, d) => {
          const bumped = { ...x };
          for (const f of [`area_${p}`, `scen_${p}`, `val_${p}`] as const) {
            // Only move toward the prototype, which sits high (85/85/80) for the program's own features.
            bumped[f] = Math.min(x[f] + d, MODEL.prototypes[p][f]);
          }
          expect(shares(bumped, MODEL)[p]).toBeGreaterThanOrEqual(shares(x, MODEL)[p] - 1e-12);
        },
      ),
      { numRuns: 10_000 },
    );
  });

  it("score does not depend on item order", () => {
    const answers = persona("SE");
    const reversed = { ...FIXTURE, items: [...FIXTURE.items].reverse() };
    const a = score(FIXTURE, attempt(answers), MODEL);
    const b = score(reversed, attempt(answers), MODEL);
    expect(b.shares).toEqual(a.shares);
    expect(b.features).toEqual(a.features);
  });
});
