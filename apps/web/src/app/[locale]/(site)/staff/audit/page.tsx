import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { z } from "zod";
import { StaffGate } from "@/components/staff/staff-gate";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Link } from "@/i18n/navigation";
import { AUDIT_PAGE, audit, listAudit } from "@/lib/audit";

const Before = z.iso.datetime().optional().catch(undefined);

async function AuditLog({
  actorId,
  searchParams,
}: {
  actorId: string;
  searchParams: Promise<{ before?: string }>;
}) {
  const t = await getTranslations("staff.audit");
  const format = await getFormatter();
  const before = Before.parse((await searchParams).before);
  const rows = await listAudit(before ? new Date(before) : undefined);
  await audit(actorId, "audit.view");
  const page = rows.slice(0, AUDIT_PAGE);
  const next = rows.length > AUDIT_PAGE ? page.at(-1)?.at : undefined;

  if (page.length === 0) return <Card className="text-ink">{t("empty")}</Card>;
  return (
    <>
      <div className="overflow-x-auto rounded-sm border border-line bg-white">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-line bg-mist text-navy">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                {t("when")}
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                {t("who")}
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                {t("what")}
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                {t("target")}
              </th>
            </tr>
          </thead>
          <tbody>
            {page.map((r) => (
              <tr key={r.id} className="border-b border-line align-top last:border-0">
                <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                  {format.dateTime(r.at, { dateStyle: "medium", timeStyle: "short" })}
                </td>
                <td className="px-4 py-3">
                  {r.actorEmail ? (
                    <span className="flex flex-col">
                      <span className="font-semibold text-navy">{r.actorName}</span>
                      <span className="break-all text-muted">{r.actorEmail}</span>
                    </span>
                  ) : (
                    <span className="text-muted">{t("student")}</span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-ink">{r.action}</td>
                <td className="px-4 py-3 font-mono text-xs break-all text-muted">
                  {r.target ?? ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {next && (
        <Link
          href={{ pathname: "/staff/audit", query: { before: next.toISOString() } }}
          className="btn btn-ghost self-start"
        >
          {t("older")}
        </Link>
      )}
    </>
  );
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ before?: string }>;
}) {
  const t = await getTranslations("staff.audit");
  const ts = await getTranslations("staff");
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-col gap-3">
        <Eyebrow>{ts("eyebrow")}</Eyebrow>
        <h1 className="text-3xl sm:text-4xl">{t("title")}</h1>
        <p className="max-w-2xl leading-relaxed text-muted">{t("lead")}</p>
        <Link href="/staff" className="btn btn-ghost self-start">
          {ts("backHome")}
        </Link>
      </div>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-sm bg-mist" />}>
        <StaffGate action="audit:read">
          {(actor) => <AuditLog actorId={actor.id} searchParams={searchParams} />}
        </StaffGate>
      </Suspense>
    </section>
  );
}
