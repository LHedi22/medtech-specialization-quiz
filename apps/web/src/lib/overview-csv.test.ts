import { expect, it } from "vitest";
import { overviewCsv } from "./overview-csv";
import { flows, summarize } from "./stats-summary";

const labels = {
  section: "Section",
  measure: "Measure",
  value: "Value",
  totals: "Totals",
  started: "Started",
  finished: "Finished",
  completion: "Completion",
  medianTime: "Median time",
  programs: "Programs",
  topPick: "top pick",
  meanShare: "mean share",
  demand: "expected demand",
  weekly: "Week of",
  flows: "Recommended vs chosen",
  matched: "Matched",
  agreement: "Agreement",
  recommendedChosen: (r: string, c: string) => `${r} -> ${c}`,
};

it("keeps small groups hidden in the export", () => {
  const csv = overviewCsv(summarize([]), flows([]), labels);
  expect(csv.startsWith("\uFEFFSection,Measure,Value\r\n")).toBe(true);
  expect(csv).toContain("Totals,Started,<5");
  expect(csv).toContain("Programs,SE top pick,<5");
  expect(csv).toContain("Recommended vs chosen,SE -> RE,<5");
  expect(csv).not.toMatch(/,0\r\n/);
});
