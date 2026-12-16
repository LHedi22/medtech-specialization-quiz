import { CURRENT_MODEL, instrumentByVersion } from "@quiz/content";
import { type Answers, score } from "@quiz/engine";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ProgramBadge, programBg } from "@/components/ui/program-badge";
import { Eyebrow } from "@/components/ui/eyebrow";
import { redirect } from "@/i18n/navigation";
import { authorize } from "@/lib/authz";
import { getAnswers, getParticipant, participantActor } from "@/lib/participant";
import { roundShares } from "@/lib/round-shares";
import { retake } from "./actions";

/**
 * Shown after submitting. Until the phase 4 report exists, it shows the program shares from
 * the draft model, computed on the server from the saved answers.
 */
async function Done() {
  const participant = await getParticipant();
  const locale = await getLocale();
  if (!participant) return redirect({ href: "/start", locale });
  if (participant.status === "in_progress") return redirect({ href: "/test", locale });
  const resource = { ownerId: participant.id };
  if (!authorize(participantActor(participant), "result:read", resource)) {
    return redirect({ href: "/start", locale });
  }
  const instrument = instrumentByVersion(participant.instrumentVersionId);
  if (!instrument) return redirect({ href: "/start", locale });

  const result = score(
    instrument,
    {
      answers: (await getAnswers(participant.id)) as Answers,
      activeMs: participant.activeMs,
      seed: participant.seed,
    },
    CURRENT_MODEL,
  );
  const t = await getTranslations();
  const rounded = roundShares(result.shares);

  return (
    <>
      <h1 className="text-3xl sm:text-4xl">{t("done.title")}</h1>
      <p className="max-w-xl leading-relaxed text-muted">
        {t("done.body", { email: participant.email ?? "" })}
      </p>
      <div className="mt-4 rounded-sm border border-line bg-white p-5 sm:p-7">
        <p className="eyebrow text-muted">{t("done.previewTitle")}</p>
        <ul className="mt-6 flex flex-col gap-5">
          {result.ranking.map((program, i) => {
            const share = rounded[program];
            return (
              <li key={program} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-3">
                    <ProgramBadge program={program} />
                    <span className="text-sm font-semibold text-navy">
                      {t(`common.programs.${program}`)}
                    </span>
                  </span>
                  <span className="text-lg font-bold text-navy tabular-nums">{share}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-mist">
                  <div
                    className={`${programBg[program]} h-full origin-left animate-grow rounded-full`}
                    style={{ width: `${share}%`, animationDelay: `${200 + i * 120}ms` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        {result.special.closeCall && (
          <p className="mt-6 text-sm leading-relaxed text-ink">{t("done.closeCall")}</p>
        )}
        <p className="mt-6 border-t border-line pt-4 text-sm text-muted">{t("done.previewNote")}</p>
      </div>
      <form
        action={retake}
        className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5"
      >
        <input type="hidden" name="locale" value={locale} />
        <button type="submit" className="btn btn-ghost">
          {t("done.retake")}
        </button>
        <p className="text-sm text-muted">{t("done.retakeNote")}</p>
      </form>
    </>
  );
}

export default async function DonePage() {
  const t = await getTranslations("done");
  return (
    <section className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-5 py-12 sm:px-8 sm:py-20">
      <Eyebrow>{t("eyebrow")}</Eyebrow>
      <Suspense fallback={<div className="h-10 w-2/3 animate-pulse rounded-sm bg-mist" />}>
        <Done />
      </Suspense>
    </section>
  );
}
