/**
 * Numerically stable softmax with a temperature.
 * Turns the three program match scores into shares that sum to 1.
 */
export function softmax(logits: readonly number[], temperature = 1): number[] {
  if (logits.length === 0) return [];
  if (!(temperature > 0)) throw new RangeError("temperature must be > 0");
  const scaled = logits.map((x) => x / temperature);
  const max = Math.max(...scaled);
  const exps = scaled.map((x) => Math.exp(x - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}
