/**
 * Cohort statistics for the dean overview. Pure: no I/O, so the suppression rules are unit
 * tested. Any group smaller than MIN_GROUP is hidden (null), and when exactly one program
 * would be hidden, the next smallest is hidden too so it cannot be worked out by subtraction.
 */
import type { Program } from "@quiz/engine";

export const MIN_GROUP = 5;
export const PROGRAMS: readonly Program[] = ["SE", "CSE", "RE"];

export type StatsRow = {
  status: string;
  activeMs: number;
  startedAt: Date;
  shares: unknown;
  helpful: number | null;
};

export type Summary = {
  started: number | null;
  finished: number | null;
  /** Finished attempts with a result: the base for top-pick percentages. */
  withResult: number | null;
  completionRate: number | null;
  medianMinutes: number | null;
  topPick: Record<Program, number | null>;
  meanShare: Record<Program, number> | null;
  expectedDemand: Record<Program, number> | null;
  helpful: { mean: number; n: number } | null;
  weekly: { week: string; started: number | null }[];
};

const FINISHED = new Set(["submitted", "scored", "flagged"]);

export const hideSmall = (n: number) => (n >= MIN_GROUP ? n : null);

function readShares(shares: unknown): Record<Program, number> | null {
  if (!shares || typeof shares !== "object") return null;
  const s = shares as Record<string, unknown>;
  return PROGRAMS.every((p) => typeof s[p] === "number")
    ? (Object.fromEntries(PROGRAMS.map((p) => [p, s[p] as number])) as Record<Program, number>)
    : null;
}

/** Hides cells under MIN_GROUP, plus a second cell when only one would be hidden. */
export function suppressCells(counts: Record<Program, number>): Record<Program, number | null> {
  const out = Object.fromEntries(PROGRAMS.map((p) => [p, hideSmall(counts[p])])) as Record<
    Program,
    number | null
  >;
  const hidden = PROGRAMS.filter((p) => out[p] === null);
  if (hidden.length === 1) {
    const next = PROGRAMS.filter((p) => out[p] !== null).sort((a, b) => counts[a] - counts[b])[0];
    if (next) out[next] = null;
  }
  return out;
}

/** Monday of the week, as YYYY-MM-DD in UTC. */
export function weekOf(d: Date): string {
  const day = (d.getUTCDay() + 6) % 7;
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return monday.toISOString().slice(0, 10);
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

export function summarize(rows: StatsRow[]): Summary {
  const finished = rows.filter((r) => FINISHED.has(r.status));
  const scored = finished
    .map((r) => readShares(r.shares))
    .filter((s): s is Record<Program, number> => s !== null);
  const enough = scored.length >= MIN_GROUP;

  const top = Object.fromEntries(PROGRAMS.map((p) => [p, 0])) as Record<Program, number>;
  const sum = Object.fromEntries(PROGRAMS.map((p) => [p, 0])) as Record<Program, number>;
  for (const s of scored) {
    const best = [...PROGRAMS].sort((a, b) => s[b] - s[a])[0]!;
    top[best] += 1;
    for (const p of PROGRAMS) sum[p] += s[p];
  }

  const ratings = rows.map((r) => r.helpful).filter((h): h is number => typeof h === "number");
  const weeks = new Map<string, number>();
  for (const r of rows) weeks.set(weekOf(r.startedAt), (weeks.get(weekOf(r.startedAt)) ?? 0) + 1);

  const started = hideSmall(rows.length);
  const done = hideSmall(finished.length);
  return {
    started,
    finished: done,
    withResult: hideSmall(scored.length),
    completionRate:
      started !== null && done !== null ? Math.round((finished.length / rows.length) * 100) : null,
    medianMinutes:
      done !== null ? Math.round(median(finished.map((r) => r.activeMs)) / 60000) : null,
    topPick: enough
      ? suppressCells(top)
      : (Object.fromEntries(PROGRAMS.map((p) => [p, null])) as Record<Program, null>),
    meanShare: enough
      ? (Object.fromEntries(PROGRAMS.map((p) => [p, Math.round(sum[p] / scored.length)])) as Record<
          Program,
          number
        >)
      : null,
    expectedDemand: enough
      ? (Object.fromEntries(PROGRAMS.map((p) => [p, Math.round(sum[p] / 100)])) as Record<
          Program,
          number
        >)
      : null,
    helpful:
      ratings.length >= MIN_GROUP
        ? {
            mean: Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10,
            n: ratings.length,
          }
        : null,
    weekly: [...weeks.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([week, n]) => ({ week, started: hideSmall(n) })),
  };
}

export type Flows = {
  matched: number | null;
  agreement: number | null;
  /** cells[recommended][chosen], hidden under MIN_GROUP */
  cells: Record<Program, Record<Program, number | null>>;
};

/** Top program from a result's shares, or null. */
export function topOf(shares: unknown): Program | null {
  const s = readShares(shares);
  return s ? [...PROGRAMS].sort((a, b) => s[b] - s[a])[0]! : null;
}

/** Recommended top pick against the program each student chose. Every cell under 5 is hidden. */
export function flows(pairs: { recommended: Program; chosen: Program }[]): Flows {
  const counts = Object.fromEntries(
    PROGRAMS.map((r) => [r, Object.fromEntries(PROGRAMS.map((c) => [c, 0]))]),
  ) as Record<Program, Record<Program, number>>;
  for (const p of pairs) counts[p.recommended][p.chosen] += 1;
  const enough = pairs.length >= MIN_GROUP;
  const same = pairs.filter((p) => p.recommended === p.chosen).length;
  return {
    matched: hideSmall(pairs.length),
    // Shown only when both sides are 5 or more: a percentage of a small group reveals it.
    agreement:
      same >= MIN_GROUP && pairs.length - same >= MIN_GROUP
        ? Math.round((same / pairs.length) * 100)
        : null,
    cells: Object.fromEntries(
      PROGRAMS.map((r) => [
        r,
        Object.fromEntries(PROGRAMS.map((c) => [c, enough ? hideSmall(counts[r][c]) : null])),
      ]),
    ) as Flows["cells"],
  };
}
