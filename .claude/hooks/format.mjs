// PostToolUse hook: format the file Claude just edited with Prettier.
// Silent on success; never blocks (formatting problems surface in `pnpm check`).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { extname } from "node:path";

const FORMATTABLE = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".cjs",
  ".json",
  ".css",
  ".md",
  ".yml",
  ".yaml",
]);

try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const file = input?.tool_input?.file_path;
  if (file && FORMATTABLE.has(extname(file))) {
    execFileSync(
      "pnpm",
      ["exec", "prettier", "--write", "--log-level", "warn", "--ignore-unknown", file],
      {
        cwd: process.env.CLAUDE_PROJECT_DIR ?? process.cwd(),
        stdio: "ignore",
        shell: process.platform === "win32",
      },
    );
  }
} catch {
  // ignore: formatting is best effort
}
process.exit(0);
