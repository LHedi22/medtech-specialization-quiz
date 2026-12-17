import {
  CURRENT_INSTRUMENT as instrument,
  CURRENT_MODEL as model,
  CURRENT_OCCUPATIONS as occupations,
  CURRENT_REPORT_BANK as bank,
} from "@quiz/content";
import { score } from "@quiz/engine";
import { describe, expect, it } from "vitest";
import { randomAnswers } from "../fixtures";
import { buildReport, renderReport } from "../index";
import { type PdfLabels, reportPdf } from "./index";

const labels: PdfLabels = {
  eyebrow: "Your report",
  title: "Your engineering path",
  legend: "Each statement is marked:",
  legendResearch: "comes from a validated scale or study,",
  legendAdvice: "is a suggestion from the team.",
  sections: {
    fit: "Fit",
    interests: "Interests",
    personality: "Personality",
    values: "Values",
    why: "Why",
    evidence: "Evidence",
    paths: "Paths",
    vision: "Vision",
  },
  versions: "Questionnaire test",
  page: "Page {page} of {total}",
};
const programNames = {
  SE: "Software Engineering",
  CSE: "Computer Systems Engineering",
  RE: "Énergies renouvelables",
};

describe("reportPdf", () => {
  it.each(["en", "fr"] as const)(
    "renders a valid multi-page PDF in %s",
    async (locale) => {
      const answers = randomAnswers(11);
      const result = score(instrument, { answers, activeMs: 900_000, seed: 3 }, model);
      const snap = buildReport({ instrument, answers, result, bank, occupations });
      const view = renderReport(snap, { bank, occupations, instrument, locale, programNames });
      const pdf = await reportPdf(view, labels);
      expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
      expect(pdf.length).toBeGreaterThan(20_000);
      const pages = pdf.toString("latin1").match(/\/Type \/Page\b/g)?.length ?? 0;
      expect(pages).toBeGreaterThanOrEqual(2);
      expect(pages).toBeLessThanOrEqual(5);
    },
    30_000,
  );
});
