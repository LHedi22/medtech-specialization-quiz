import type { Program } from "./programs";

export const RIASEC = ["R", "I", "A", "S", "E", "C"] as const;
export type Riasec = (typeof RIASEC)[number];

export const MINORS = ["AI", "Cyber", "Robotics", "Cloud"] as const;
export type Minor = (typeof MINORS)[number];

export const MINORS_BY_PROGRAM: Record<Program, readonly Minor[]> = {
  SE: ["AI", "Cyber"],
  CSE: ["Robotics", "Cloud"],
  RE: [],
};

export const BIG_FIVE = ["E", "A", "C", "N", "O"] as const;
export type BigFive = (typeof BIG_FIVE)[number];

/** Tags hidden from students. Option tags may mix programs and RIASEC letters, e.g. ["SE", "A"]. */
export type Tag = Program | Riasec;

/** The minimal item shape the engine needs. `packages/content` items satisfy it. */
export type EngineItem =
  | { id: string; part: "profile" | "experience"; format: string }
  | {
      id: string;
      part: "interests";
      format: "tri";
      scale: { riasec: Riasec } | { area: Program } | { minor: Minor };
    }
  | {
      id: string;
      part: "scenarios";
      format: "pick1" | "rate_set";
      options: { id: string; tags: readonly Tag[] }[];
    }
  | { id: string; part: "values"; format: "pick2"; options: { id: string; tags: readonly Tag[] }[] }
  | { id: string; part: "personality"; format: "likert5"; trait: BigFive; reverse: boolean };

export type Instrument = { version: string; items: readonly EngineItem[] };

/** Raw answer values as the client sends them. */
export type AnswerValue =
  | 0
  | 1
  | 2 // tri: dislike, unsure, like
  | number // likert5: 1..5
  | string // pick1: option id
  | readonly string[] // pick2: option ids
  | Readonly<Record<string, number>> // rate_set: option id -> 1..5
  | null;

export type Answers = Readonly<Record<string, AnswerValue>>;

export type Attempt = {
  answers: Answers;
  /** Active time on the test in milliseconds (excludes time in background). */
  activeMs: number;
  /** Seed for the bootstrap; stored with the attempt so results are reproducible. */
  seed: number;
};

/** The 15 program-model features, each 0..100. */
export const FEATURES = [
  "R",
  "I",
  "A",
  "S",
  "E",
  "C",
  "area_SE",
  "area_CSE",
  "area_RE",
  "scen_SE",
  "scen_CSE",
  "scen_RE",
  "val_SE",
  "val_CSE",
  "val_RE",
] as const;
export type Feature = (typeof FEATURES)[number];
export type FeatureVector = Record<Feature, number>;

export const BLOCKS = {
  interests: FEATURES.slice(0, 9),
  scenarios: FEATURES.slice(9, 12),
  values: FEATURES.slice(12),
} as const;
export type Block = keyof typeof BLOCKS;

/** Launch model M0: expert prototypes, block weights, softmax temperature. Loaded from models/*.json. */
export type ShareModelM0 = {
  kind: "share";
  method: "prototype-softmax";
  version: string;
  status: "candidate" | "approved" | "live";
  blockWeights: Record<Block, number>;
  /** Softmax sharpness: shares = softmax(k * match). */
  k: number;
  prototypes: Record<Program, FeatureVector>;
  thresholds: {
    closeCallPoints: number;
    flatTopShare: number;
    interestLow: number;
    interestHigh: number;
    minorTieWithin: number;
    cloudMinCseArea: number;
    minActiveMs: number;
  };
  bootstrap: { resamples: number; interval: number };
};
