import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { z } from "zod";
import { ReportBody } from "@/components/report/report-body";
import { Link, redirect } from "@/i18n/navigation";
import { auditRead, getSharedAttempt } from "@/lib/advising";
import { authorize } from "@/lib/authz";
import { renderAttemptReport } from "@/lib/report-view";
import { getSession, toActor } from "@/lib/session";

const GrantId = z.uuid();

async function SharedReport({ params }: { params: Promise<{ grantId: string }> }) {
  const session = await getSession();
  const locale = (await getLocale()) as "en" | "fr";
  if (!session) return redirect({ href: "/staff/sign-in", locale });
  const actor = toActor(session);
  const t = await getTranslations("staff.shared");
  const notFound = (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl">{t("missing")}</h1>
      <Link href="/staff" className="btn btn-ghost self-start">
        {t("back")}
      </Link>
    </div>
  );

  const grantId = GrantId.safeParse((await params).grantId);
  if (!grantId.success || !actor) return notFound;
  const shared = await getSharedAttempt(grantId.data, actor.id);
  if (!shared) return notFound;
  const resource = {
    ownerId: shared.attempt.id,
    sharedWith: [{ userId: shared.advisorId, scope: shared.scope }],
  };
  if (!authorize(actor, "result:read", resource)) return notFound;
  const showPersonality = authorize(actor, "result:read-personality", resource);

  const r = await renderAttemptReport(shared.attempt, locale);
  if (!r) return notFound;
  await auditRead(actor.id, `report.read.${shared.scope}`, `grant:${grantId.data}`);

  const format = await getFormatter();
  const ts = await getTranslations("report.share");
  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-3 rounded-sm bg-teal-50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-navy">
          {t("banner", {
            email: shared.attempt.email ?? "",
            date: format.dateTime(shared.sharedAt, { dateStyle: "medium" }),
          })}{" "}
          <span className="font-semibold">· {ts(shared.scope)}</span>
          {!showPersonality && <span className="block text-muted">{t("personalityHidden")}</span>}
        </p>
        <Link href="/staff" className="btn btn-ghost self-start sm:self-auto">
          {t("back")}
        </Link>
      </div>
      <ReportBody r={r} showPersonality={showPersonality} />
    </div>
  );
}

export default function SharedReportPage({ params }: { params: Promise<{ grantId: string }> }) {
  return (
    <article className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-10 sm:px-8 sm:py-16">
      <Suspense fallback={<div className="h-40 w-full animate-pulse rounded-sm bg-mist" />}>
        <SharedReport params={params} />
      </Suspense>
    </article>
  );
}
