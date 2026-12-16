import { instrumentByVersion, runnerView } from "@quiz/content";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { redirect } from "@/i18n/navigation";
import { authorize } from "@/lib/authz";
import { getAnswers, getParticipant, participantActor } from "@/lib/participant";
import { Runner } from "./runner";

async function Test() {
  const participant = await getParticipant();
  const locale = (await getLocale()) as "en" | "fr";
  if (!participant || !authorize(participantActor(participant), "test:take")) {
    return redirect({ href: "/start", locale });
  }
  if (participant.status !== "in_progress") return redirect({ href: "/test/done", locale });
  const instrument = instrumentByVersion(participant.instrumentVersionId);
  if (!instrument) return redirect({ href: "/start", locale });

  return (
    <Runner
      attemptId={participant.id}
      view={runnerView(instrument, participant.seed, locale)}
      saved={await getAnswers(participant.id)}
      activeMs={participant.activeMs}
    />
  );
}

export default async function TestPage() {
  const t = await getTranslations("test");
  return (
    <section className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 py-6 sm:px-8 sm:py-12">
      <Suspense
        fallback={
          <div role="status" className="flex flex-col gap-4">
            <span className="sr-only">{t("loading")}</span>
            <div className="h-1.5 w-full rounded-full bg-line" />
            <div className="h-24 w-full animate-pulse rounded-sm bg-mist" />
          </div>
        }
      >
        <Test />
      </Suspense>
    </section>
  );
}
