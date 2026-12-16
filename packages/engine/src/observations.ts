/**
 * Step 2: turn raw answers into item-level observations on a 0..100 scale, grouped by feature.
 * Keeping observations (not just means) lets the bootstrap resample items within each scale.
 */
import { PROGRAMS, type Program } from "./programs";
import {
  BIG_FIVE,
  FEATURES,
  MINORS,
  type AnswerValue,
  type Answers,
  type BigFive,
  type EngineItem,
  type Feature,
  type Instrument,
  type Minor,
} from "./types";

export type Observations = {
  features: Record<Feature, number[]>;
  minors: Record<Minor, number[]>;
  personality: Record<BigFive, number[]>;
  /** R, I and program-area items, for the engineering-interest level. */
  engineering: number[];
};

const TRI_POINTS = [0, 50, 100] as const;

const isTri = (v: AnswerValue): v is 0 | 1 | 2 => v === 0 || v === 1 || v === 2;
const isLikert = (v: AnswerValue): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5;
const rateToPoints = (r: number) => (r - 1) * 25;

function empty<K extends string>(keys: readonly K[]): Record<K, number[]> {
  return Object.fromEntries(keys.map((k) => [k, [] as number[]])) as Record<K, number[]>;
}

export function collectObservations(instrument: Instrument, answers: Answers): Observations {
  const obs: Observations = {
    features: empty(FEATURES),
    minors: empty(MINORS),
    personality: empty(BIG_FIVE),
    engineering: [],
  };

  for (const item of instrument.items) {
    const value = answers[item.id];
    if (value === undefined || value === null) continue;
    addItem(obs, item, value);
  }
  return obs;
}

function addItem(obs: Observations, item: EngineItem, value: AnswerValue) {
  switch (item.part) {
    case "interests": {
      if (!isTri(value)) return;
      const points = TRI_POINTS[value];
      const scale = item.scale;
      if ("riasec" in scale) {
        obs.features[scale.riasec].push(points);
        if (scale.riasec === "R" || scale.riasec === "I") obs.engineering.push(points);
      } else if ("area" in scale) {
        obs.features[`area_${scale.area}`].push(points);
        obs.engineering.push(points);
      } else {
        obs.minors[scale.minor].push(points);
      }
      return;
    }
    case "scenarios": {
      for (const program of PROGRAMS) {
        const tagged = item.options.filter((o) => o.tags.includes(program));
        if (tagged.length === 0) continue;
        if (item.format === "pick1") {
          if (typeof value !== "string" || !item.options.some((o) => o.id === value)) continue;
          obs.features[`scen_${program}`].push(tagged.some((o) => o.id === value) ? 100 : 0);
        } else {
          if (typeof value !== "object" || Array.isArray(value)) continue;
          const ratings = tagged
            .map((o) => (value as Record<string, number>)[o.id])
            .filter((r): r is number => isLikert(r ?? null));
          if (ratings.length === 0) continue;
          obs.features[`scen_${program}`].push(
            ratings.reduce((a, r) => a + rateToPoints(r), 0) / ratings.length,
          );
        }
      }
      return;
    }
    case "values": {
      if (!Array.isArray(value)) return;
      const picked = new Set(value as readonly string[]);
      for (const program of PROGRAMS) {
        const tagged = item.options.filter((o) => o.tags.includes(program as Program));
        if (tagged.length === 0) continue;
        obs.features[`val_${program}`].push(tagged.some((o) => picked.has(o.id)) ? 100 : 0);
      }
      return;
    }
    case "personality": {
      if (!isLikert(value)) return;
      obs.personality[item.trait].push(rateToPoints(item.reverse ? 6 - value : value));
      return;
    }
    default:
      return; // profile and experience parts are not scored
  }
}

export const NEUTRAL = 50;

/** Mean of observations, or the neutral midpoint when a scale has no answers. */
export function mean(xs: readonly number[]): number {
  return xs.length === 0 ? NEUTRAL : xs.reduce((a, b) => a + b, 0) / xs.length;
}
