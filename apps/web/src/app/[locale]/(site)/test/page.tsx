import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Link, redirect } from "@/i18n/navigation";
import { assertAuthorized } from "@/lib/authz";
import { getParticipant, participantActor } from "@/lib/participant";

/** Placeholder until phase 3 builds the questionnaire. Shows that the attempt exists. */
async function Attempt() {
  const participant = await getParticipant();
  const locale = await getLocale();
  if (!participant) return redirect({ href: "/start", locale });
  assertAuthorized(participantActor(participant), "test:take");
  const t = await getTranslations("test");
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">{t("title")}</h1>
      <p className="max-w-xl leading-relaxed text-muted">
        {t("sendTo", { email: participant.email ?? "" })}
      </p>
      <Card className="mt-4 flex items-center justify-between gap-4">
        <span className="font-semibold text-navy">{t("status")}</span>
        <span className="rounded-xs bg-mist px-3 py-1.5 text-xs font-bold tracking-wider text-navy uppercase">
          {t("comingSoon")}
        </span>
      </Card>
      <Link href="/start" className="inline-flex min-h-12 items-center font-semibold text-teal">
        {t("changeEmail")}
      </Link>
    </>
  );
}

export default async function TestPage() {
  const t = await getTranslations("test");
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-5 py-12 sm:px-8 sm:py-20">
      <Eyebrow>{t("eyebrow")}</Eyebrow>
      <Suspense fallback={<div className="h-10 w-2/3 animate-pulse rounded-sm bg-mist" />}>
        <Attempt />
      </Suspense>
    </section>
  );
}
