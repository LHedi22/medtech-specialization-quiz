import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { percent } from "@/lib/percent";
import { Suspense } from "react";
import { StaffGate } from "@/components/staff/staff-gate";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ProgramBadge, programBg } from "@/components/ui/program-badge";
import { Link } from "@/i18n/navigation";
import { audit } from "@/lib/audit";
import { cohortFlows, cohortSummary } from "@/lib/stats";
import { PROGRAMS } from "@/lib/stats-summary";
import { ExportButton } from "./export-button";

async function Overview({ actorId }: { actorId: string }) {
  const t = await getTranslations("staff.overview");
  const tc = await getTranslations("common");
  const format = await getFormatter();
  const [s, f] = await Promise.all([cohortSummary(), cohortFlows()]);
  const locale = (await getLocale()) as "en" | "fr";
  await audit(actorId, "stats.view");
  const hidden = t("hidden");
  const show = (n: number | null, suffix = "") => (n === null ? hidden : `${n}${suffix}`);

  const tiles = [
    { label: t("started"), value: show(s.started) },
    { label: t("finished"), value: show(s.finished) },
    { label: t("completion"), value: show(s.completionRate, "%") },
    { label: t("medianTime"), value: show(s.medianMinutes, " min") },
    {
      label: t("helpful"),
      value: s.helpful ? `${format.number(s.helpful.mean)} / 5` : hidden,
      note: s.helpful ? t("ratings", { n: s.helpful.n }) : undefined,
    },
  ];
  const base = s.withResult ?? 0;

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((tile) => (
          <li key={tile.label}>
            <Card className="flex h-full flex-col gap-1 p-4 sm:p-5">
              <span className="text-sm text-muted">{tile.label}</span>
              <span className="text-2xl font-bold text-navy tabular-nums">{tile.value}</span>
              {tile.note && <span className="text-xs text-muted">{tile.note}</span>}
            </Card>
          </li>
        ))}
      </ul>

      <section aria-labelledby="programs" className="flex flex-col gap-4">
        <h2 id="programs" className="text-xl">
          {t("programsTitle")}
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-muted">{t("programsLead")}</p>
        <div className="overflow-x-auto rounded-sm border border-line bg-white">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-line bg-mist text-navy">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  {t("program")}
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  {t("topPick")}
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  {t("meanShare")}
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  {t("demand")}
                </th>
              </tr>
            </thead>
            <tbody>
              {PROGRAMS.map((p) => {
                const top = s.topPick[p];
                const pct = top !== null && base > 0 ? Math.round((top / base) * 100) : null;
                return (
                  <tr key={p} className="border-b border-line last:border-0">
                    <th scope="row" className="px-4 py-3 font-semibold text-navy">
                      <span className="flex items-center gap-2">
                        <ProgramBadge program={p} />
                        {tc(`programs.${p}`)}
                      </span>
                    </th>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-3">
                        <span className="w-20 tabular-nums">
                          {top === null ? hidden : `${top} (${percent(pct!, locale)})`}
                        </span>
                        {pct !== null && (
                          <span aria-hidden className="h-2 w-24 rounded-full bg-mist">
                            <span
                              className={`block h-2 rounded-full ${programBg[p]}`}
                              style={{ width: `${pct}%` }}
                            />
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {s.meanShare ? `${s.meanShare[p]}%` : hidden}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {s.expectedDemand ? s.expectedDemand[p] : hidden}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="flows" className="flex flex-col gap-4">
        <h2 id="flows" className="text-xl">
          {t("flowsTitle")}
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-muted">
          {f.matched === null
            ? t("flowsEmpty")
            : f.agreement === null
              ? t("flowsLeadMatched", { matched: f.matched })
              : t("flowsLead", { matched: f.matched, agreement: f.agreement })}
        </p>
        {f.matched !== null && (
          <div className="overflow-x-auto rounded-sm border border-line bg-white">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <caption className="sr-only">{t("flowsCaption")}</caption>
              <thead className="border-b border-line bg-mist text-navy">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t("recommended")}
                  </th>
                  {PROGRAMS.map((c) => (
                    <th key={c} scope="col" className="px-4 py-3 font-semibold">
                      {t("chose", { program: c })}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PROGRAMS.map((r) => (
                  <tr key={r} className="border-b border-line last:border-0">
                    <th scope="row" className="px-4 py-3 font-semibold text-navy">
                      <span className="flex items-center gap-2">
                        <ProgramBadge program={r} />
                        {tc(`programs.${r}`)}
                      </span>
                    </th>
                    {PROGRAMS.map((c) => (
                      <td
                        key={c}
                        className={`px-4 py-3 tabular-nums ${r === c ? "font-bold text-navy" : ""}`}
                      >
                        {show(f.cells[r][c])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="weeks" className="flex flex-col gap-4">
        <h2 id="weeks" className="text-xl">
          {t("weeklyTitle")}
        </h2>
        {s.weekly.length === 0 ? (
          <Card className="text-ink">{t("empty")}</Card>
        ) : (
          <div className="overflow-x-auto rounded-sm border border-line bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-mist text-navy">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t("weekOf")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t("started")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {s.weekly.map((w) => (
                  <tr key={w.week} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">
                      {format.dateTime(new Date(`${w.week}T12:00:00Z`), { dateStyle: "medium" })}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{show(w.started)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="max-w-2xl text-sm leading-relaxed text-muted">{t("privacy")}</p>
      <ExportButton locale={locale} />
    </>
  );
}

export default async function OverviewPage() {
  const t = await getTranslations("staff.overview");
  const ts = await getTranslations("staff");
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-col gap-3">
        <Eyebrow>{ts("eyebrow")}</Eyebrow>
        <h1 className="text-3xl sm:text-4xl">{t("title")}</h1>
        <p className="max-w-2xl leading-relaxed text-muted">{t("lead")}</p>
        <Link href="/staff" className="btn btn-ghost self-start">
          {ts("backHome")}
        </Link>
      </div>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-sm bg-mist" />}>
        <StaffGate action="stats:read">{(actor) => <Overview actorId={actor.id} />}</StaffGate>
      </Suspense>
    </section>
  );
}
