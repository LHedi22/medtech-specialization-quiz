import { CURRENT_INSTRUMENT as instrument } from "@quiz/content";
import { type Answers, mulberry32 } from "@quiz/engine";

/** Random but valid answers for every item. Tests only. */
export function randomAnswers(seed: number): Answers {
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
