import {
  CURRENT_INSTRUMENT as instrument,
  CURRENT_MODEL as model,
  CURRENT_OCCUPATIONS as occupations,
  CURRENT_REPORT_BANK as bank,
  isValidAnswer,
} from "@quiz/content";
import { type Answers, mulberry32, type Program, score } from "@quiz/engine";
import { describe, expect, it } from "vitest";
import { buildReport, pearson, renderReport, ReportSnapshot } from "./index";

const names = {
  SE: "Software Engineering",
  CSE: "Computer Systems Engineering",
  RE: "Renewable Energy Engineering",
};

function randomAnswers(seed: number): Answers {
  const r = mulberry32(seed);
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
  const a: Record<string, unknown> = {};
  for (const item of instrument.items) {
    const ids = "options" in item && item.options ? item.options.map((o) => o.id) : [];
    switch (item.format) {
      case "tri":
        a[item.id] = pick([0, 1, 2]);
        break;
      case "likert5":
      case "scale5":
        a[item.id] = pick([1, 2, 3, 4, 5]);
        break;
      case "pick1":
      case "select":
        a[item.id] = pick(ids);
        break;
      case "pick2": {
        const first = pick(ids);
        a[item.id] = [first, pick(ids.filter((i) => i !== first))];
        break;
      }
      case "multi":
        a[item.id] = ids.filter(() => r() < 0.4);
        break;
      case "rate_set":
        a[item.id] = Object.fromEntries(ids.map((i) => [i, pick([1, 2, 3, 4, 5])]));
        break;
    }
  }
  return a as Answers;
}

/** A student who likes one program's activities and choices, and nothing else. */
function persona(program: Program, extra: Record<string, unknown> = {}): Answers {
  const a = randomAnswers(1) as Record<string, unknown>;
  for (const item of instrument.items) {
    if (item.part === "interests") {
      const s = item.scale;
      a[item.id] =
        "area" in s ? (s.area === program ? 2 : 0) : "riasec" in s ? (s.riasec === "I" ? 2 : 1) : 1;
    }
    if (item.part === "scenarios" && item.format === "pick1") {
      a[item.id] = item.options.find((o) => o.tags.includes(program))?.id;
    }
    if (item.part === "scenarios" && item.format === "rate_set") {
      a[item.id] = Object.fromEntries(
        item.options.map((o) => [o.id, o.tags.includes(program) ? 5 : 1]),
      );
    }
    if (item.part === "values") {
      const mine = item.options.filter((o) => o.tags.includes(program)).map((o) => o.id);
      const rest = item.options.filter((o) => !o.tags.includes(program)).map((o) => o.id);
      a[item.id] = [...mine, ...rest].slice(0, 2);
    }
  }
  return { ...a, ...extra } as Answers;
}

function report(answers: Answers, seed = 7) {
  const result = score(instrument, { answers, activeMs: 900_000, seed }, model);
  return buildReport({ instrument, answers, result, bank, occupations });
}

describe("buildReport", () => {
  it("produces a valid snapshot that renders in both languages for 300 random students", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const answers = randomAnswers(seed);
      for (const item of instrument.items) expect(isValidAnswer(item, answers[item.id])).toBe(true);
      const snap = report(answers, seed);
      expect(ReportSnapshot.safeParse(snap).success).toBe(true);
      expect(snap.fit.shares.SE + snap.fit.shares.CSE + snap.fit.shares.RE).toBe(100);
      for (const locale of ["en", "fr"] as const) {
        const view = renderReport(snap, {
          bank,
          occupations,
          instrument,
          locale,
          programNames: names,
        });
        const json = JSON.stringify(view);
        expect(json).not.toMatch(/\{\w+\}/); // every slot filled
        expect(view.paths.programs.every((p) => p.roles.length > 0)).toBe(true);
      }
    }
  });

  it("is deterministic", () => {
    const answers = randomAnswers(42);
    expect(report(answers)).toEqual(report(answers));
  });

  it("gives a software-minded student Software first, with software roles and an SE minor", () => {
    const snap = report(
      persona("SE", {
        "x.done": ["a"],
        "x.project": "a",
        "x.courses": ["prog"],
        "x.confidence": { a: 5, b: 2, c: 2 },
      }),
    );
    expect(snap.fit.ranking[0]).toBe("SE");
    expect(snap.fit.labels.SE).toBe("strong");
    expect(snap.paths[0]).toMatchObject({ program: "SE" });
    expect(["AI", "Cyber"]).toContain(snap.paths[0]!.minor);
    const ids = new Set(
      occupations.occupations.filter((o) => o.programs.includes("SE")).map((o) => o.id),
    );
    expect(snap.paths[0]!.roles.every((r) => ids.has(r))).toBe(true);
    expect(snap.evidence.kind).toBe("agrees");
    expect(snap.nextSteps[0]).toEqual({ key: "advisor", program: "SE" });
  });

  it("points a student whose experience differs from their interests to both", () => {
    const snap = report(
      persona("RE", { "x.done": ["b"], "x.project": "b", "x.courses": ["elec"] }),
    );
    expect(snap.fit.ranking[0]).toBe("RE");
    expect(snap.evidence).toMatchObject({ kind: "differs", program: "CSE" });
  });

  it("only suggests CSE + Cloud to students with some hardware interest", () => {
    const cloudFan: Record<string, unknown> = {};
    for (const item of instrument.items) {
      if (item.part === "interests" && "minor" in item.scale) {
        cloudFan[item.id] = item.scale.minor === "Cloud" ? 2 : 0;
      }
    }
    const snap = report(persona("SE", cloudFan));
    const cse = snap.paths.find((p) => p.program === "CSE")!;
    expect(cse.minor).toBe("Robotics");
    expect(cse.cloudNote).toBe(true);
  });

  it("sends low-interest students to an advisor first", () => {
    const a = persona("SE") as Record<string, unknown>;
    for (const item of instrument.items) if (item.part === "interests") a[item.id] = 0;
    const snap = report(a as Answers);
    expect(snap.fit.lead).toBe("lowInterest");
    expect(snap.nextSteps[0]).toEqual({ key: "advisorGeneral" });
  });
});

describe("pearson", () => {
  it("is 1 for the same shape and 0 without spread", () => {
    expect(pearson([1, 2, 3], [10, 20, 30])).toBeCloseTo(1);
    expect(pearson([1, 2, 3], [3, 2, 1])).toBeCloseTo(-1);
    expect(pearson([5, 5, 5], [1, 2, 3])).toBe(0);
  });
});
