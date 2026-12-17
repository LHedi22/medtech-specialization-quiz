/** The dean overview as CSV. Hidden cells stay hidden ("<5"). Pure, so it is unit tested. */
import { type Flows, PROGRAMS, type Summary } from "./stats-summary";

const cell = (v: number | null | undefined) => (v === null || v === undefined ? "<5" : String(v));
const esc = (s: string) => (/[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

export type CsvLabels = {
  section: string;
  measure: string;
  value: string;
  totals: string;
  started: string;
  finished: string;
  completion: string;
  medianTime: string;
  programs: string;
  topPick: string;
  meanShare: string;
  demand: string;
  weekly: string;
  flows: string;
  matched: string;
  agreement: string;
  recommendedChosen: (recommended: string, chosen: string) => string;
};

export function overviewCsv(s: Summary, f: Flows, l: CsvLabels): string {
  const rows: string[][] = [[l.section, l.measure, l.value]];
  rows.push(
    [l.totals, l.started, cell(s.started)],
    [l.totals, l.finished, cell(s.finished)],
    [l.totals, l.completion, s.completionRate === null ? "<5" : `${s.completionRate}%`],
    [l.totals, l.medianTime, s.medianMinutes === null ? "<5" : `${s.medianMinutes} min`],
  );
  for (const p of PROGRAMS) {
    rows.push(
      [l.programs, `${p} ${l.topPick}`, cell(s.topPick[p])],
      [l.programs, `${p} ${l.meanShare}`, s.meanShare ? `${s.meanShare[p]}%` : "<5"],
      [l.programs, `${p} ${l.demand}`, s.expectedDemand ? String(s.expectedDemand[p]) : "<5"],
    );
  }
  for (const w of s.weekly) rows.push([l.weekly, w.week, cell(w.started)]);
  rows.push(
    [l.flows, l.matched, cell(f.matched)],
    [l.flows, l.agreement, f.agreement === null ? "<5" : `${f.agreement}%`],
  );
  for (const r of PROGRAMS)
    for (const c of PROGRAMS) rows.push([l.flows, l.recommendedChosen(r, c), cell(f.cells[r][c])]);
  // BOM so Excel opens accents correctly
  return `\uFEFF${rows.map((r) => r.map(esc).join(",")).join("\r\n")}\r\n`;
}
