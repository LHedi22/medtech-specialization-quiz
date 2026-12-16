import { mulberry32 } from "@quiz/engine";
import type { Instrument, Item } from "./schema";

/**
 * The order one student sees the items in. Parts keep the instrument's order; inside the long
 * interest and personality parts, items are shuffled with the attempt's seed (reduces order
 * effects, and the same attempt always gets the same order on any device).
 */
const SHUFFLED_PARTS = new Set<Item["part"]>(["interests", "personality"]);

export function testPlan(instrument: Instrument, seed: number): Item[] {
  const rand = mulberry32(seed);
  return instrument.parts.flatMap(({ id }) => {
    const items = instrument.items.filter((i) => i.part === id);
    if (!SHUFFLED_PARTS.has(id as Item["part"])) return items;
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j]!, out[i]!];
    }
    return out;
  });
}
