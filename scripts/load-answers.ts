/**
 * Writes load/answers.json: a few valid answer sets for the k6 load test, built from the
 * current item bank so the test never sends answers the server would refuse.
 */
import { CURRENT_INSTRUMENT } from "../packages/content/src/index";
import { writeFileSync } from "node:fs";
import { randomAnswers } from "../packages/report/src/fixtures";

const sets = [11, 22, 33, 44, 55].map((seed) => {
  const answers = randomAnswers(seed) as Record<string, unknown>;
  return CURRENT_INSTRUMENT.items.map((item) => ({ itemId: item.id, value: answers[item.id] }));
});
writeFileSync(new URL("../load/answers.json", import.meta.url), JSON.stringify(sets));
console.log(`load/answers.json: ${sets.length} sets of ${sets[0]!.length} answers`);
