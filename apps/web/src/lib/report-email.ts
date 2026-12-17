import "server-only";
import { getTranslations } from "next-intl/server";
import { canSendEmail, sendReport } from "./email";
import { env } from "./env";
import type { Participant } from "./participant";
import { buildReportPdf } from "./report-pdf";
import { renderAttemptReport } from "./report-view";

/**
 * Emails a finished attempt its report as a PDF, to the address the student typed for it.
 * The caller has already authorized the participant. Never logs the address or the report.
 */
export async function emailReport(participant: Participant & { email: string | null }) {
  if (!participant.email || !canSendEmail()) return false;
  const locale = participant.locale === "fr" ? "fr" : "en";
  const view = await renderAttemptReport(participant, locale);
  if (!view) return false;
  const { pdf, filename } = await buildReportPdf(view, locale);
  const t = await getTranslations({ locale, namespace: "reportEmail" });
  const link = env.APP_URL ? `${env.APP_URL.replace(/\/$/, "")}/${locale}` : undefined;
  await sendReport(participant.email, {
    subject: t("subject"),
    text: [t("hello"), "", t("body"), "", t("advice"), link ? `\n${link}` : "", "", t("noReply")]
      .join("\n")
      .replace(/\n{3,}/g, "\n\n"),
    attachment: { filename, content: Buffer.from(pdf) },
  });
  return true;
}
