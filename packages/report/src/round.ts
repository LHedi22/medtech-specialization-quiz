/** Rounds percentages to whole numbers that still add up to 100 (largest remainder method). */
export function roundShares<K extends string>(shares: Record<K, number>): Record<K, number> {
  const keys = Object.keys(shares) as K[];
  const floors = keys.map((k) => Math.floor(shares[k]));
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = keys
    .map((k, i) => ({ i, rest: shares[k] - floors[i]! }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i]! += 1;
    left -= 1;
  }
  return Object.fromEntries(keys.map((k, i) => [k, floors[i]!])) as Record<K, number>;
}
