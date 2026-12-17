import type { Program } from "@quiz/engine";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ProgramBadge } from "@/components/ui/program-badge";
import { Link, redirect } from "@/i18n/navigation";
import { listSharedWith } from "@/lib/advising";
import { type Actor, authorize } from "@/lib/authz";
import { percent } from "@/lib/percent";
import { getSession, toActor } from "@/lib/session";

/** Top program and its share, from the stored result's shares. */
function topProgram(shares: unknown): { program: Program; share: number } | null {
  if (!shares || typeof shares !== "object") return null;
  const entries = Object.entries(shares as Record<string, number>).filter(
    (e): e is [Program, number] => ["SE", "CSE", "RE"].includes(e[0]) && typeof e[1] === "number",
  );
  const best = entries.sort((a, b) => b[1] - a[1])[0];
  return best ? { program: best[0], share: Math.round(best[1]) } : null;
}

async function AdvisorList({ advisorId }: { advisorId: string }) {
  const t = await getTranslations("staff.advisor");
  const ts = await getTranslations("report.share");
  const format = await getFormatter();
  const locale = await getLocale();
  const rows = await listSharedWith(advisorId);
  if (rows.length === 0) {
    return <Card className="mt-4 text-ink">{t("empty")}</Card>;
  }
  return (
    <ul className="mt-4 flex flex-col gap-3">
      {rows.map((row) => {
        const top = topProgram(row.shares);
        return (
          <li key={row.grantId}>
            <Link
              href={`/staff/reports/${row.grantId}`}
              className="flex min-h-12 flex-col gap-3 rounded-sm border border-line bg-white p-5 transition-colors hover:border-teal sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="flex flex-col gap-1">
                <span className="font-semibold break-all text-navy">{row.email}</span>
                <span className="text-sm text-muted">
                  {t("sharedOn", { date: format.dateTime(row.sharedAt, { dateStyle: "medium" }) })}{" "}
                  · {ts(row.scope)}
                </span>
              </span>
              {top && (
                <span className="flex items-center gap-2">
                  <ProgramBadge program={top.program} />
                  <span className="font-bold text-navy tabular-nums">
                    {percent(top.share, locale)}
                  </span>
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function StaffLinks({ actor }: { actor: Actor | null }) {
  const links = [
    { href: "/staff/overview", action: "stats:read", key: "overview" },
    { href: "/staff/import", action: "choices:import", key: "import" },
    { href: "/staff/audit", action: "audit:read", key: "audit" },
  ] as const;
  const allowed = links.filter((l) => actor && authorize(actor, l.action));
  return <StaffLinkList keys={allowed.map((l) => ({ href: l.href, key: l.key }))} />;
}

async function StaffLinkList({
  keys,
}: {
  keys: {
    href: "/staff/overview" | "/staff/import" | "/staff/audit";
    key: "overview" | "import" | "audit";
  }[];
}) {
  const t = await getTranslations("staff");
  if (keys.length === 0) {
    return <p className="max-w-xl leading-relaxed text-muted">{t("lead")}</p>;
  }
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
      {keys.map(({ href, key }) => (
        <li key={key}>
          <Link
            href={href}
            className="flex min-h-12 flex-col gap-1 rounded-sm border border-line bg-white p-5 transition-colors hover:border-teal"
          >
            <span className="font-semibold text-navy">{t(`links.${key}.title`)}</span>
            <span className="text-sm text-muted">{t(`links.${key}.text`)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function Welcome() {
  const session = await getSession();
  const locale = await getLocale();
  if (!session) return redirect({ href: "/staff/sign-in", locale });
  const t = await getTranslations("staff");
  const actor = toActor(session);
  const firstName = session.user.name.split(" ")[0] || (session.user.email.split("@")[0] ?? "");
  const isAdvisor = actor && authorize(actor, "advising:list");
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">{t("greeting", { name: firstName })}</h1>
      {isAdvisor ? (
        <>
          <p className="max-w-xl leading-relaxed text-muted">{t("advisor.lead")}</p>
          <h2 className="mt-6 text-xl">{t("advisor.title")}</h2>
          <AdvisorList advisorId={actor.id} />
        </>
      ) : (
        <StaffLinks actor={actor} />
      )}
    </>
  );
}

export default async function StaffPage() {
  const t = await getTranslations("staff");
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-5 py-12 sm:px-8 sm:py-20">
      <Eyebrow>{t("eyebrow")}</Eyebrow>
      <Suspense fallback={<div className="h-10 w-2/3 animate-pulse rounded-sm bg-mist" />}>
        <Welcome />
      </Suspense>
    </section>
  );
}
