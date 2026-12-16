/**
 * Parity fixtures shared with the Python reference scorer in ml/. The same seed always produces
 * the same 1,000 profiles; `pnpm parity:write` regenerates ml/fixtures/m0-parity.json.
 */
import { shares } from "./model";
import { mulberry32 } from "./rng";
import { FEATURES, type FeatureVector, type ShareModelM0 } from "./types";

export function parityCases(model: ShareModelM0, n = 1000, seed = 20261216) {
  const rand = mulberry32(seed);
  const cases = [];
  for (let i = 0; i < n; i++) {
    const features = Object.fromEntries(
      FEATURES.map((f) => [f, Math.round(rand() * 10000) / 100]),
    ) as FeatureVector;
    cases.push({ features, shares: shares(features, model) });
  }
  return { modelVersion: model.version, seed, cases };
}
