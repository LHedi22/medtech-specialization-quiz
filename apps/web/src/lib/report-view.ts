import { CURRENT_OCCUPATIONS, CURRENT_REPORT_BANK, instrumentByVersion } from "@quiz/content";
import type { Program } from "@quiz/engine";
import { type Locale, renderReport } from "@quiz/report";
import { getTranslations } from "next-intl/server";
import { authorize } from "@/lib/authz";
import { type Participant, participantActor } from "@/lib/participant";
import { getOrCreateResult } from "@/lib/results";

const PROGRAMS: Program[] = ["SE", "CSE", "RE"];

/**
 * The rendered report for this participant, or null when they may not see one yet
 * (test still running, not authorized, unknown questionnaire version).
 * Shared by the /report page and the PDF route so both always show the same words.
 */
export async function getReportView(participant: Participant, locale: Locale) {
  if (participant.status === "in_progress") return null;
  if (!authorize(participantActor(participant), "result:read", { ownerId: participant.id })) {
    return null;
  }
  return renderAttemptReport(participant, locale);
}

/** Renders a finished attempt's report. No access check: callers must authorize first. */
export async function renderAttemptReport(participant: Participant, locale: Locale) {
  if (participant.status === "in_progress") return null;
  const snapshot = await getOrCreateResult(participant);
  const instrument = instrumentByVersion(participant.instrumentVersionId);
  if (!snapshot || !instrument) return null;
  const tc = await getTranslations({ locale, namespace: "common" });
  return renderReport(snapshot, {
    bank: CURRENT_REPORT_BANK,
    occupations: CURRENT_OCCUPATIONS,
    instrument,
    locale,
    programNames: Object.fromEntries(PROGRAMS.map((p) => [p, tc(`programs.${p}`)])) as Record<
      Program,
      string
    >,
  });
}
