import type { Instrument, Occupations, ReportBank } from "@quiz/content";
import {
  type Answers,
  MINORS_BY_PROGRAM,
  PROGRAMS,
  type Program,
  type ScoreResult,
} from "@quiz/engine";
import { roundShares } from "./round";
import { ReportSnapshot } from "./snapshot";

type Level = "low" | "mid" | "high";
/** Same as the model's thresholds.closeCallPoints, applied to the rounded shares shown. */
const CLOSE_CALL_POINTS = 10;
const RIASEC = ["R", "I", "A", "S", "E", "C"] as const;

/** Provisional cut-offs on the 0-100 scale until local norms exist. */
export const levelOf = (score: number): Level => (score < 40 ? "low" : score > 60 ? "high" : "mid");

/** Pearson correlation; 0 when either side has no spread. */
export function pearson(a: readonly number[], b: readonly number[]): number {
  const n = a.length;
  const ma = a.reduce((s, x) => s + x, 0) / n;
  const mb = b.reduce((s, x) => s + x, 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    num += (a[i]! - ma) * (b[i]! - mb);
    da += (a[i]! - ma) ** 2;
    db += (b[i]! - mb) ** 2;
  }
  return da === 0 || db === 0 ? 0 : num / Math.sqrt(da * db);
}

/** Program tags in the experience part the student said yes to. */
function experienceTags(instrument: Instrument, answers: Answers) {
  const counts: Record<Program, number> = { SE: 0, CSE: 0, RE: 0 };
  const done = new Set<Program>();
  for (const item of instrument.items) {
    if (item.part !== "experience") continue;
    const value = answers[item.id];
    const chosen: string[] = [];
    if (typeof value === "string") chosen.push(value);
    else if (Array.isArray(value)) chosen.push(...(value as string[]));
    else if (value && typeof value === "object") {
      for (const [id, r] of Object.entries(value as Record<string, number>))
        if (r >= 4) chosen.push(id);
    }
    for (const id of chosen) {
      const option = item.options.find((o) => o.id === id);
      for (const tag of option?.tags ?? []) {
        if ((PROGRAMS as readonly string[]).includes(tag)) {
          counts[tag as Program] += 1;
          if (item.id === "x.done") done.add(tag as Program);
        }
      }
    }
  }
  return { counts, done };
}

export type BuildInput = {
  instrument: Instrument;
  answers: Answers;
  result: ScoreResult;
  bank: ReportBank;
  occupations: Occupations;
};

/** Turns a score into the report snapshot. Pure: the same inputs always give the same report. */
export function buildReport({
  instrument,
  answers,
  result,
  bank,
  occupations,
}: BuildInput): ReportSnapshot {
  const shares = roundShares(result.shares);
  const ranking = result.ranking as [Program, Program, Program];
  const [top, second] = ranking;
  const { strong, good } = bank.fit.thresholds;
  const label = (p: Program) =>
    shares[p] >= strong ? "strong" : shares[p] >= good ? "good" : "possible";

  // The lead must agree with the numbers and labels the student sees, which are rounded:
  // a 45% "Strong fit" is never called flat, and a 10-point displayed gap is never a close call.
  const flat = result.special.flat && shares[top] < strong;
  const closeCall = result.special.closeCall && shares[top] - shares[second] < CLOSE_CALL_POINTS;
  // Low overall interest averages every program area, so a student who loves software but not
  // hardware or energy can fall under it. Lead with it only when the top program's own area
  // interest is low too.
  const lowInterest =
    result.special.lowInterest && levelOf(result.features[`area_${top}`]) === "low";
  const lead = lowInterest ? "lowInterest" : flat ? "flat" : closeCall ? "closeCall" : "clear";

  const riasecScores = Object.fromEntries(RIASEC.map((k) => [k, result.features[k]])) as Record<
    (typeof RIASEC)[number],
    number
  >;
  const studentVector = RIASEC.map((k) => riasecScores[k]);
  const similarity = (id: string) => {
    const o = occupations.occupations.find((x) => x.id === id)!;
    return pearson(
      studentVector,
      RIASEC.map((k) => o.profile[k]),
    );
  };
  const byFit = (a: { id: string }, b: { id: string }) =>
    similarity(b.id) - similarity(a.id) || a.id.localeCompare(b.id);

  const paths = ranking.map((program) => {
    const options = [...MINORS_BY_PROGRAM[program]].sort(
      (a, b) => result.minorScores[b] - result.minorScores[a] || a.localeCompare(b),
    );
    let minor = options[0] ?? null;
    let cloudNote = false;
    // CSE + Cloud only for students with some hardware interest; others are told Software covers cloud.
    if (minor === "Cloud" && result.features.area_CSE < 50) {
      minor = options.find((m) => m !== "Cloud") ?? null;
      cloudNote = true;
    }
    const roles = occupations.occupations
      .filter((o) => !o.cross && o.programs.includes(program))
      .sort(byFit)
      .slice(0, 4)
      .map((o) => o.id);
    return { program, minor, cloudNote, roles };
  });

  const vision = occupations.occupations
    .filter((o) => o.cross)
    .sort(byFit)
    .slice(0, 4)
    .map((o) => o.id);

  const values = instrument.items
    .filter((i) => i.part === "values")
    .flatMap((item) => {
      const picked = answers[item.id];
      if (!Array.isArray(picked)) return [];
      return (picked as string[]).map((optionId) => {
        const tag = item.options
          .find((o) => o.id === optionId)
          ?.tags.find((t) => (PROGRAMS as readonly string[]).includes(t));
        return { itemId: item.id, optionId, program: (tag as Program | undefined) ?? null };
      });
    });

  const why = Object.fromEntries(
    PROGRAMS.map((p) => {
      const seen = new Set<string>();
      const top3: string[] = [];
      for (const c of result.why[p]) {
        if (c.value <= 0 || top3.length === 3) break;
        const key = c.feature.startsWith("val_") ? "val" : c.feature;
        if (seen.has(key)) continue;
        seen.add(key);
        top3.push(c.feature);
      }
      return [p, top3];
    }),
  ) as Record<Program, string[]>;

  const { counts, done } = experienceTags(instrument, answers);
  const max = Math.max(...PROGRAMS.map((p) => counts[p]));
  const leaders = PROGRAMS.filter((p) => counts[p] === max);
  const expProgram = max >= 2 && leaders.length === 1 ? leaders[0]! : null;
  const evidence = {
    kind: (max === 0
      ? "nothing"
      : !expProgram
        ? "mixed"
        : expProgram === top
          ? "agrees"
          : "differs") as "nothing" | "mixed" | "agrees" | "differs",
    program: expProgram,
    untried: max === 0 ? [] : [top, second].filter((p) => !done.has(p)),
  };

  const nextSteps: ReportSnapshot["nextSteps"] =
    lead === "flat" || lead === "lowInterest"
      ? [{ key: "advisorGeneral" }, { key: "infoSession" }]
      : [
          { key: "advisor", program: top },
          { key: "student", program: lead === "closeCall" ? second : top },
          { key: "tryProject", program: evidence.untried[0] ?? top },
          { key: "infoSession" },
        ];

  const p = result.personality;
  const personality = {
    O: { score: p.O, level: levelOf(p.O) },
    C: { score: p.C, level: levelOf(p.C) },
    E: { score: p.E, level: levelOf(p.E) },
    A: { score: p.A, level: levelOf(p.A) },
    S: { score: 100 - p.N, level: levelOf(100 - p.N) },
  };

  return ReportSnapshot.parse({
    schema: 1,
    versions: {
      instrument: result.instrumentVersion,
      model: result.modelVersion,
      bank: bank.version,
      occupations: occupations.version,
    },
    fit: {
      ranking,
      shares,
      intervals: result.intervals,
      labels: { SE: label("SE"), CSE: label("CSE"), RE: label("RE") },
      lead,
      interest: {
        score: result.engineeringInterest.score,
        level: result.engineeringInterest.level,
      },
    },
    riasec: { code: result.hollandCode, scores: riasecScores },
    personality,
    values,
    why,
    evidence,
    paths,
    vision,
    nextSteps,
    flags: result.flags,
  });
}
