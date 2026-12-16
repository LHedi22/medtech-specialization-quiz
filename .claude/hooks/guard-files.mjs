// PreToolUse hook: stop edits that break project rules (see CLAUDE.md).
// Exit code 2 blocks the tool call and shows the message to Claude.
import { existsSync, readFileSync } from "node:fs";
import { relative, sep } from "node:path";

const input = JSON.parse(readFileSync(0, "utf8"));
const file = input?.tool_input?.file_path;
if (!file) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const rel = relative(root, file).split(sep).join("/");

const block = (msg) => {
  process.stderr.write(msg + "\n");
  process.exit(2);
};

if (/^\.env(\.|$)/.test(rel.split("/").pop() ?? "") && !rel.endsWith(".env.example")) {
  block(`Blocked: ${rel} holds secrets. Ask Hedi to change it, or update .env.example instead.`);
}
if (rel.startsWith("models/") && rel.endsWith(".json")) {
  block(
    "Blocked: model files are exported by the ml/ lab. Add a new version through ml/ and parity tests.",
  );
}
if (rel.startsWith("packages/db/drizzle/") && existsSync(file)) {
  block("Blocked: applied migrations are immutable. Change the schema and run `pnpm db:generate`.");
}
process.exit(0);
