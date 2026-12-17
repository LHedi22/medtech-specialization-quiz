/**
 * Parses the registrar's CSV of final program choices. Pure, so it is unit tested.
 * Accepts comma, semicolon or tab separators (French Excel uses ";"), a header row with an email
 * column and a program column, and programs written as codes or full names in EN or FR.
 */
import type { Program } from "@quiz/engine";
import { z } from "zod";

export const MAX_ROWS = 5000;
// Server actions accept 1 MB bodies by default; leave room for the form encoding.
export const MAX_BYTES = 900_000;

export type ChoiceRow = { email: string; program: Program };
export type RowError = { line: number; reason: "email" | "program" | "duplicate" };
export type Parsed =
  | { ok: true; rows: ChoiceRow[]; errors: RowError[] }
  | { ok: false; reason: "empty" | "header" | "tooMany" };

const Email = z.email();

const PROGRAM_WORDS: [Program, RegExp][] = [
  ["CSE", /^(cse|.*(computer systems?|syst[eè]mes? informatiques?|informatique embarqu).*)$/i],
  ["SE", /^(se|gl|.*(software|logiciel).*)$/i],
  ["RE", /^(re|ere|.*(renewable|renouvelable|[eé]nerg).*)$/i],
];

export function toProgram(value: string): Program | null {
  const v = value.trim();
  for (const [program, re] of PROGRAM_WORDS) if (re.test(v)) return program;
  return null;
}

function splitLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i]!;
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === sep && !quoted) {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

export function parseChoices(text: string): Parsed {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l, i) => ({ l, line: i + 1 }))
    .filter(({ l }) => l.trim() !== "");
  if (lines.length < 2) return { ok: false, reason: "empty" };
  if (lines.length - 1 > MAX_ROWS) return { ok: false, reason: "tooMany" };

  const first = lines[0]!.l;
  const count = (c: string) => first.split(c).length - 1;
  const sep = [";", "\t", ","].reduce((best, c) => (count(c) > count(best) ? c : best), ",");
  const header = splitLine(first, sep).map((h) => h.toLowerCase());
  const emailCol = header.findIndex((h) => /e-?mail|courriel/.test(h));
  const programCol = header.findIndex((h) =>
    /program|fili[eè]re|choice|choix|sp[eé]cialit/.test(h),
  );
  if (emailCol < 0 || programCol < 0 || emailCol === programCol) {
    return { ok: false, reason: "header" };
  }

  const rows: ChoiceRow[] = [];
  const errors: RowError[] = [];
  const seen = new Set<string>();
  for (const { l, line } of lines.slice(1)) {
    const cells = splitLine(l, sep);
    const email = (cells[emailCol] ?? "").toLowerCase();
    const program = toProgram(cells[programCol] ?? "");
    if (!Email.safeParse(email).success) errors.push({ line, reason: "email" });
    else if (!program) errors.push({ line, reason: "program" });
    else if (seen.has(email)) errors.push({ line, reason: "duplicate" });
    else {
      seen.add(email);
      rows.push({ email, program });
    }
  }
  return { ok: true, rows, errors };
}
