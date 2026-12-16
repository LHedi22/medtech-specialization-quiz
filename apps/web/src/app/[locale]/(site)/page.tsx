import type { Program } from "@quiz/engine";
import { getTranslations } from "next-intl/server";
import { ArrowDown, ArrowRight, Check } from "@/components/icons";
import { ResultPreview } from "@/components/landing/result-preview";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ProgramBadge, programBg } from "@/components/ui/program-badge";

const STEPS = ["answer", "discover", "explore"] as const;
const PROGRAMS: Program[] = ["SE", "CSE", "RE"];
const PRINCIPLES = ["noTest", "research", "privacy"] as const;

export default async function LandingPage() {
  const t = await getTranslations("landing");
  const tc = await getTranslations("common");

  return (
    <>
      {/* Hero */}
      <section className="overflow-hidden">
        <div className="mx-auto grid w-full max-w-6xl gap-14 px-5 pt-10 pb-16 sm:px-8 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16 lg:pt-24 lg:pb-28">
          <div className="flex animate-rise flex-col gap-6">
            <Eyebrow>{t("eyebrow")}</Eyebrow>
            <h1 className="text-display">{t("title")}</h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted">{t("lead")}</p>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:gap-5">
              <ButtonLink href="/sign-in" className="w-full sm:w-auto">
                {t("start")}
                <ArrowRight />
              </ButtonLink>
              <a
                href="#how"
                className="inline-flex min-h-12 items-center justify-center gap-2 font-semibold text-navy hover:text-teal sm:justify-start"
              >
                {t("howLink")}
                <ArrowDown width={18} height={18} />
              </a>
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-sm font-medium text-navy">
              {(["time", "maths", "lang"] as const).map((k) => (
                <li key={k} className="flex items-center gap-2">
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-orange" />
                  {t(`facts.${k}`)}
                </li>
              ))}
            </ul>
          </div>
          <div className="animate-rise [animation-delay:120ms]">
            <ResultPreview />
          </div>
        </div>
      </section>

      {/* How it works: green band, numbered like the admissions steps on smu.tn */}
      <section id="how" className="scroll-mt-20 bg-green text-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
          <p className="eyebrow text-yellow">{t("how.eyebrow")}</p>
          <h2 className="mt-4 max-w-2xl text-3xl text-white sm:text-4xl">{t("how.title")}</h2>
          <ol className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-8">
            {STEPS.map((step, i) => (
              <li key={step} className="flex flex-col gap-3 border-t border-white/25 pt-6">
                <span className="text-4xl font-bold text-yellow tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="text-xl text-white uppercase">{t(`how.steps.${step}.title`)}</h3>
                <p className="leading-relaxed text-white/85">{t(`how.steps.${step}.body`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Programs */}
      <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <Eyebrow>{t("programs.eyebrow")}</Eyebrow>
        <h2 className="mt-4 text-3xl sm:text-4xl">{t("programs.title")}</h2>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {PROGRAMS.map((p) => (
            <li
              key={p}
              className="relative flex flex-col gap-4 overflow-hidden rounded-sm border border-line bg-white p-6"
            >
              <span aria-hidden className={`${programBg[p]} absolute inset-x-0 top-0 h-1`} />
              <ProgramBadge program={p} className="self-start" />
              <h3 className="text-xl leading-snug">{tc(`programs.${p}`)}</h3>
              <p className="leading-relaxed text-ink/85">{t(`programs.${p}.body`)}</p>
              <p className="mt-auto text-sm font-medium text-muted">{t(`programs.${p}.minors`)}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Principles */}
      <section className="bg-mist">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.3fr] lg:py-20">
          <div>
            <Eyebrow>{t("principles.eyebrow")}</Eyebrow>
            <h2 className="mt-4 text-3xl sm:text-4xl">{t("principles.title")}</h2>
          </div>
          <ul className="flex flex-col">
            {PRINCIPLES.map((k) => (
              <li key={k} className="flex gap-4 border-b border-line py-5 first:pt-0 last:border-0">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xs bg-teal text-white">
                  <Check width={16} height={16} />
                </span>
                <p className="text-lg leading-relaxed text-ink">{t(`principles.items.${k}`)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Final call to action */}
      <section className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 px-5 py-16 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:py-20">
        <h2 className="text-3xl sm:text-4xl">{t("finalCta")}</h2>
        <ButtonLink href="/sign-in" className="w-full sm:w-auto">
          {t("start")}
          <ArrowRight />
        </ButtonLink>
      </section>
    </>
  );
}
