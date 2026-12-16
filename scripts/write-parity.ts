import { writeFileSync } from "node:fs";
import { join } from "node:path";
import model from "../models/share-m0-0.1.0.json" with { type: "json" };
import { parityCases } from "../packages/engine/src/parity";
import type { ShareModelM0 } from "../packages/engine/src/types";

const out = join(import.meta.dirname, "..", "ml", "fixtures", "m0-parity.json");
writeFileSync(out, JSON.stringify(parityCases(model as unknown as ShareModelM0)) + "\n");
console.log(`wrote ${out}`);
