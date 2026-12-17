import { getTranslations } from "next-intl/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { overviewCsv } from "@/lib/overview-csv";
import { allow, clientIp, RULES } from "@/lib/rate-limit";
import { EXPORT_OVERVIEW_PATH, verifyLink } from "@/lib/signed-link";
import { cohortFlows, cohortSummary } from "@/lib/stats";

const Query = z.object({ locale: z.enum(["en", "fr"]) });

/**
 * The dean overview as CSV. The link is signed for one hour by the overview page, which
 * authorizes and audits it; the CSV holds the same small-group-suppressed numbers as the page.
 */
export async function GET(req: NextRequest) {
  const search = req.nextUrl.searchParams;
  const query = Query.safeParse({ locale: search.get("locale") });
  if (!query.success || !verifyLink(EXPORT_OVERVIEW_PATH, search)) {
    return new Response("Link expired or invalid", { status: 403 });
  }
  if (!(await allow(RULES.pdf, await clientIp()))) {
    return new Response("Too many requests", { status: 429 });
  }
  const locale = query.data.locale;
  const t = await getTranslations({ locale, namespace: "staff.overview" });
  const csv = overviewCsv(await cohortSummary(), await cohortFlows(), {
    section: t("csv.section"),
    measure: t("csv.measure"),
    value: t("csv.value"),
    totals: t("csv.totals"),
    started: t("started"),
    finished: t("finished"),
    completion: t("completion"),
    medianTime: t("medianTime"),
    programs: t("programsTitle"),
    topPick: t("topPick"),
    meanShare: t("meanShare"),
    demand: t("demand"),
    weekly: t("weekOf"),
    flows: t("flowsTitle"),
    matched: t("matched"),
    agreement: t("agreement"),
    recommendedChosen: (recommended, chosen) => t("csv.pair", { recommended, chosen }),
  });
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="medtech-overview-${date}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
