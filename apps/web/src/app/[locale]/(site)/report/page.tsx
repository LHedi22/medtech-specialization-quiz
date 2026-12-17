import { getLocale, getTranslations } from "next-intl/server";
import { after } from "next/server";
import { Suspense } from "react";
import { ReportBody } from "@/components/report/report-body";
import { redirect } from "@/i18n/navigation";
import { getParticipant } from "@/lib/participant";
import { emailReport } from "@/lib/report-email";
import { getReportView } from "@/lib/report-view";
import { ShareAndFeedback } from "@/components/report/share-and-feedback";
import { retake } from "./actions";

async function Report() {
  const participant = await getParticipant();
  const locale = (await getLocale()) as "en" | "fr";
  if (!participant) return redirect({ href: "/start", locale });
  if (participant.status === "in_progress") return redirect({ href: "/test", locale });
  const r = await getReportView(participant, locale);
  if (!r) return redirect({ href: "/start", locale });

  const t = await getTranslations("report");
  // If the report email failed earlier (provider busy, quota), opening the report retries it.
  // The claim in emailReport makes this a no-op once the email has gone out.
  after(() => emailReport(participant).catch(() => console.error("report email retry failed")));

  return (
    <div className="flex flex-col gap-12">
      {r.lowQuality && (
        <aside
          role="note"
          aria-labelledby="quality-title"
          className="flex flex-col gap-3 rounded-sm border border-l-4 border-line border-l-orange bg-mist p-5 sm:p-7"
        >
          <h2 id="quality-title" className="text-xl">
            {t("quality.title")}
          </h2>
          <p className="max-w-2xl leading-relaxed text-ink">{t("quality.body")}</p>
          <form action={retake}>
            <input type="hidden" name="locale" value={locale} />
            <button type="submit" className="btn btn-primary">
              {t("retake")}
            </button>
          </form>
        </aside>
      )}
      <ReportBody r={r} />

      <ShareAndFeedback attemptId={participant.id} locale={locale} />

      <footer className="flex flex-col gap-6">
        <p className="max-w-2xl leading-relaxed text-ink">{r.disclaimer}</p>
        <p className="text-sm text-muted">{t("sentTo", { email: participant.email ?? "" })}</p>
        <a
          href={`/api/report/pdf?locale=${locale}`}
          download
          className="btn btn-primary self-start"
        >
          {t("download")}
        </a>
        <form action={retake} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          <input type="hidden" name="locale" value={locale} />
          <button type="submit" className="btn btn-ghost">
            {t("retake")}
          </button>
          <p className="text-sm text-muted">{t("retakeNote")}</p>
        </form>
        <p className="text-xs text-muted">
          {t("versions", {
            instrument: r.versions.instrument,
            model: r.versions.model,
            bank: r.versions.bank,
          })}
        </p>
      </footer>
    </div>
  );
}

export default async function ReportPage() {
  return (
    <article className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-10 sm:px-8 sm:py-16">
      <Suspense fallback={<div className="h-40 w-full animate-pulse rounded-sm bg-mist" />}>
        <Report />
      </Suspense>
    </article>
  );
}
