import "server-only";
import type { Locale } from "@quiz/report";
import { reportPdf } from "@quiz/report/pdf";
import { getTranslations } from "next-intl/server";
import type { getReportView } from "./report-view";

type View = NonNullable<Awaited<ReturnType<typeof getReportView>>>;

/** The report PDF and its file name, in the given language. Shared by the download and the email. */
export async function buildReportPdf(view: View, locale: Locale) {
  const t = await getTranslations({ locale, namespace: "report" });
  const pdf = await reportPdf(view, {
    eyebrow: t("eyebrow"),
    title: t("title"),
    legend: t("legend"),
    legendResearch: t("legendResearch"),
    legendAdvice: t("legendAdvice"),
    sections: {
      fit: t("sections.fit"),
      interests: t("sections.interests"),
      personality: t("sections.personality"),
      values: t("sections.values"),
      why: t("sections.why"),
      evidence: t("sections.evidence"),
      paths: t("sections.paths"),
      vision: t("sections.vision"),
    },
    versions: t("versions", {
      instrument: view.versions.instrument,
      model: view.versions.model,
      bank: view.versions.bank,
    }),
    page: t("pdfPage", { page: "{page}", total: "{total}" }),
  });
  return { pdf, filename: `${t("pdfFile")}.pdf` };
}
