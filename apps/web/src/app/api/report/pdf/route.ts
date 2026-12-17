import { z } from "zod";
import { authorize } from "@/lib/authz";
import { getParticipant, participantActor } from "@/lib/participant";
import { allow, RULES } from "@/lib/rate-limit";
import { buildReportPdf } from "@/lib/report-pdf";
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

  const { pdf, filename } = await buildReportPdf(view, locale);

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
