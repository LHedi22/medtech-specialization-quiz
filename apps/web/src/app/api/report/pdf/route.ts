import { reportPdf } from "@quiz/report/pdf";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { authorize } from "@/lib/authz";
import { getParticipant, participantActor } from "@/lib/participant";
import { allow, RULES } from "@/lib/rate-limit";
import { getReportView } from "@/lib/report-view";

const Query = z.object({ locale: z.enum(["en", "fr"]).default("en") });

/** The participant's own report as a PDF. The attempt cookie is the only key. */
export async function GET(request: Request) {
  const parsed = Query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return new Response("Bad request", { status: 400 });
  const { locale } = parsed.data;

  const participant = await getParticipant();
  if (!authorize(participantActor(participant), "result:read", { ownerId: participant?.id })) {
    return new Response("Not found", { status: 404 });
  }
  if (participant && !(await allow(RULES.pdf, participant.id))) {
    return new Response("Too many requests", { status: 429, headers: { "Retry-After": "60" } });
  }
  // getReportView also refuses attempts that are still in progress.
  const view = participant ? await getReportView(participant, locale) : null;
  if (!view) return new Response("Not found", { status: 404 });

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

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${t("pdfFile")}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
