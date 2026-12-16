/**
 * Step 4: launch program-fit model M0. Each program has an expert prototype; the match is
 * 100 minus the block-weighted mean absolute distance; softmax(k * match) gives the shares.
 */
import { softmax } from "./softmax";
import { PROGRAMS, type Program } from "./programs";
import { BLOCKS, type Block, type Feature, type FeatureVector, type ShareModelM0 } from "./types";

export function blockDistance(x: FeatureVector, proto: FeatureVector, block: Block): number {
  const fs = BLOCKS[block];
  return fs.reduce((a, f) => a + Math.abs(x[f] - proto[f]), 0) / fs.length;
}

export function matches(x: FeatureVector, model: ShareModelM0): Record<Program, number> {
  const out = {} as Record<Program, number>;
  for (const p of PROGRAMS) {
    let d = 0;
    for (const b of Object.keys(BLOCKS) as Block[])
      d += model.blockWeights[b] * blockDistance(x, model.prototypes[p], b);
    out[p] = 100 - d;
  }
  return out;
}

export function shares(x: FeatureVector, model: ShareModelM0): Record<Program, number> {
  const m = matches(x, model);
  const s = softmax(
    PROGRAMS.map((p) => m[p]),
    1 / model.k,
  );
  return Object.fromEntries(PROGRAMS.map((p, i) => [p, s[i]!])) as Record<Program, number>;
}

export type Contribution = { feature: Feature; block: Block; value: number };

/**
 * Step 7: why a program scored as it did. Each feature's closeness to the program's prototype,
 * weighted like the match, minus its average closeness to all three prototypes. Positive values
 * are features that pull the student toward this program more than toward the others.
 */
export function contributions(
  x: FeatureVector,
  model: ShareModelM0,
): Record<Program, Contribution[]> {
  const closeness = (p: Program, f: Feature, b: Block) =>
    (model.blockWeights[b] / BLOCKS[b].length) * (100 - Math.abs(x[f] - model.prototypes[p][f]));
  const out = {} as Record<Program, Contribution[]>;
  for (const p of PROGRAMS) {
    const list: Contribution[] = [];
    for (const b of Object.keys(BLOCKS) as Block[]) {
      for (const f of BLOCKS[b]) {
        const avg = PROGRAMS.reduce((a, q) => a + closeness(q, f, b), 0) / PROGRAMS.length;
        list.push({ feature: f, block: b, value: closeness(p, f, b) - avg });
      }
    }
    out[p] = list.sort((a, b) => b.value - a.value);
  }
  return out;
}
