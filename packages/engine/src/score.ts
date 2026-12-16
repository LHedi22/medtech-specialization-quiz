/**
 * The engine entry point: a pure function of (instrument, attempt, model).
 * Same inputs always give the same result.
 */
import { mean, collectObservations, type Observations } from "./observations";
import { contributions, shares, type Contribution } from "./model";
import { PROGRAMS, type Program } from "./programs";
import { mulberry32, quantile, resample } from "./rng";
import {
  BIG_FIVE,
  FEATURES,
  MINORS_BY_PROGRAM,
  type Attempt,
  type BigFive,
  type FeatureVector,
  type Instrument,
  type Minor,
  type ShareModelM0,
} from "./types";

export type QualityFlag = "too_fast" | "straight_lining" | "incomplete";
export type InterestLevel = "low" | "medium" | "high";

export type ScoreResult = {
  instrumentVersion: string;
  modelVersion: string;
  features: FeatureVector;
  /** Shares in percent, summing to 100 (before rounding). */
  shares: Record<Program, number>;
  intervals: Record<Program, [number, number]>;
  ranking: Program[];
  engineeringInterest: { score: number; level: InterestLevel };
  special: { closeCall: boolean; flat: boolean; lowInterest: boolean };
  flags: QualityFlag[];
  minors: Minor[];
  minorScores: Record<Minor, number>;
  personality: Record<BigFive, number>;
  hollandCode: string;
  why: Record<Program, Contribution[]>;
};

export function featureVector(obs: Observations): FeatureVector {
  return Object.fromEntries(FEATURES.map((f) => [f, mean(obs.features[f])])) as FeatureVector;
}

function toPercent(s: Record<Program, number>): Record<Program, number> {
  return Object.fromEntries(PROGRAMS.map((p) => [p, s[p] * 100])) as Record<Program, number>;
}

/** Step 5: bootstrap items within each scale to get an interval per program share. */
function bootstrapIntervals(
  obs: Observations,
  model: ShareModelM0,
  seed: number,
): Record<Program, [number, number]> {
  const rand = mulberry32(seed);
  const draws: Record<Program, number[]> = { SE: [], CSE: [], RE: [] };
  for (let r = 0; r < model.bootstrap.resamples; r++) {
    const x = Object.fromEntries(
      FEATURES.map((f) => [f, mean(resample(obs.features[f], rand))]),
    ) as FeatureVector;
    const s = shares(x, model);
    for (const p of PROGRAMS) draws[p].push(s[p] * 100);
  }
  const lo = (1 - model.bootstrap.interval) / 2;
  const out = {} as Record<Program, [number, number]>;
  for (const p of PROGRAMS) {
    const sorted = draws[p].sort((a, b) => a - b);
    out[p] = [quantile(sorted, lo), quantile(sorted, 1 - lo)];
  }
  return out;
}

/** Step 1: response quality. A flag asks for a retake; it never changes a score. */
function qualityFlags(
  instrument: Instrument,
  attempt: Attempt,
  model: ShareModelM0,
): QualityFlag[] {
  const flags: QualityFlag[] = [];
  if (attempt.activeMs < model.thresholds.minActiveMs) flags.push("too_fast");

  const same = (format: string) => {
    const vals = instrument.items
      .filter((i) => i.format === format)
      .map((i) => attempt.answers[i.id])
      .filter((v) => typeof v === "number");
    return vals.length >= 10 && vals.every((v) => v === vals[0]);
  };
  if (same("tri") || same("likert5")) flags.push("straight_lining");

  const scored = instrument.items.filter((i) => i.part !== "profile" && i.part !== "experience");
  const answered = scored.filter(
    (i) => attempt.answers[i.id] !== undefined && attempt.answers[i.id] !== null,
  );
  if (answered.length < scored.length) flags.push("incomplete");
  return flags;
}

/** Step 6 (minors): within the top program, the stronger minor area, or both when tied. */
function pickMinors(
  top: Program,
  minorScores: Record<Minor, number>,
  x: FeatureVector,
  model: ShareModelM0,
): Minor[] {
  const candidates = MINORS_BY_PROGRAM[top].filter(
    (m) => m !== "Cloud" || x.area_CSE >= model.thresholds.cloudMinCseArea,
  );
  if (candidates.length === 0) return [];
  const best = Math.max(...candidates.map((m) => minorScores[m]));
  return candidates.filter((m) => best - minorScores[m] <= model.thresholds.minorTieWithin);
}

export function score(instrument: Instrument, attempt: Attempt, model: ShareModelM0): ScoreResult {
  const obs = collectObservations(instrument, attempt.answers);
  const x = featureVector(obs);
  const s = toPercent(shares(x, model));
  const ranking = [...PROGRAMS].sort((a, b) => s[b] - s[a]);
  const [top, second] = ranking as [Program, Program, Program];

  const interest = mean(obs.engineering);
  const { interestLow, interestHigh, closeCallPoints, flatTopShare } = model.thresholds;
  const level: InterestLevel =
    interest < interestLow ? "low" : interest > interestHigh ? "high" : "medium";

  const minorScores = Object.fromEntries(
    (Object.keys(obs.minors) as Minor[]).map((m) => [m, mean(obs.minors[m])]),
  ) as Record<Minor, number>;

  const riasecSorted = (["R", "I", "A", "S", "E", "C"] as const)
    .map((l, i) => ({ l, v: x[l], i }))
    .sort((a, b) => b.v - a.v || a.i - b.i);

  return {
    instrumentVersion: instrument.version,
    modelVersion: model.version,
    features: x,
    shares: s,
    intervals: bootstrapIntervals(obs, model, attempt.seed),
    ranking,
    engineeringInterest: { score: interest, level },
    special: {
      closeCall: s[top] - s[second] < closeCallPoints,
      flat: s[top] < flatTopShare,
      lowInterest: level === "low",
    },
    flags: qualityFlags(instrument, attempt, model),
    minors: pickMinors(top, minorScores, x, model),
    minorScores,
    personality: Object.fromEntries(BIG_FIVE.map((t) => [t, mean(obs.personality[t])])) as Record<
      BigFive,
      number
    >,
    hollandCode: riasecSorted
      .slice(0, 3)
      .map((r) => r.l)
      .join(""),
    why: contributions(x, model),
  };
}
