/**
 * Fails when the message files of the web app do not share exactly the same keys,
 * or when a value is empty. Run with `pnpm i18n:check` (part of `pnpm check`).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(import.meta.dirname, "..", "apps", "web", "messages");
const BASE = "en";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out.set(key, v);
    else for (const [kk, vv] of flatten(v, key)) out.set(kk, vv);
  }
  return out;
}

if (!existsSync(dir)) {
  console.log("i18n: no messages directory yet, skipping");
  process.exit(0);
}

const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
const load = (f: string) => flatten(JSON.parse(readFileSync(join(dir, f), "utf8")) as Tree);
const base = load(`${BASE}.json`);
let errors = 0;

for (const file of files) {
  const messages = load(file);
  for (const key of base.keys()) {
    if (!messages.has(key)) {
      console.error(`${file}: missing "${key}"`);
      errors++;
    }
  }
  for (const [key, value] of messages) {
    if (!base.has(key)) {
      console.error(`${file}: extra key "${key}" not in ${BASE}.json`);
      errors++;
    }
    if (value.trim() === "") {
      console.error(`${file}: empty value for "${key}"`);
      errors++;
    }
  }
}

if (errors > 0) {
  console.error(`i18n: ${errors} problem(s) in ${files.join(", ")}`);
  process.exit(1);
}
console.log(`i18n: ${files.length} locale file(s), ${base.size} keys, all aligned`);
