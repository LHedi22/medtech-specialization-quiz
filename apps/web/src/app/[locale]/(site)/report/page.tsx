import { CURRENT_OCCUPATIONS, CURRENT_REPORT_BANK, instrumentByVersion } from "@quiz/content";
import type { Program } from "@quiz/engine";
import { renderReport } from "@quiz/report";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { LevelDots, Marked, ScoreBar, Section } from "@/components/report/parts";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ProgramBadge, programBg } from "@/components/ui/program-badge";
import { redirect } from "@/i18n/navigation";
import { authorize } from "@/lib/authz";
import { getParticipant, participantActor } from "@/lib/participant";
import { getOrCreateResult } from "@/lib/results";
import { retake } from "./actions";

const PROGRAMS: Program[] = ["SE", "CSE", "RE"];

async function Report() {
  const participant = await getParticipant();
  const locale = (await getLocale()) as "en" | "fr";
  if (!participant) return redirect({ href: "/start", locale });
  if (participant.status === "in_progress") return redirect({ href: "/test", locale });
  if (!authorize(participantActor(participant), "result:read", { ownerId: participant.id })) {
    return redirect({ href: "/start", locale });
  }
  const snapshot = await getOrCreateResult(participant);
  const instrument = instrumentByVersion(participant.instrumentVersionId);
  if (!snapshot || !instrument) return redirect({ href: "/start", locale });

  const t = await getTranslations("report");
  const tc = await getTranslations("common");
  const r = renderReport(snapshot, {
    bank: CURRENT_REPORT_BANK,
    occupations: CURRENT_OCCUPATIONS,
    instrument,
    locale,
    programNames: Object.fromEntries(PROGRAMS.map((p) => [p, tc(`programs.${p}`)])) as Record<
      Program,
      string
    >,
  });
  const m = r.markers;

  return (
    <div className="flex flex-col gap-12">
      {/* 1. Fit at a glance */}
      <header className="flex animate-rise flex-col gap-6">
        <Eyebrow>{t("eyebrow")}</Eyebrow>
        <h1 className="text-display">{t("title")}</h1>
        <div className="flex flex-col gap-2 text-lg leading-relaxed text-ink">
          {r.fit.lead.map((line, i) => (
            <p key={i}>
              <Marked line={line} markers={m} />
            </p>
          ))}
        </div>
        <div className="rounded-sm border border-line bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="eyebrow text-muted">{t("sections.fit")}</h2>
            <p className="text-sm text-muted">
              {r.fit.interest.label}:{" "}
              <span className="font-bold text-navy">{r.fit.interest.text}</span>
            </p>
          </div>
          <ul className="mt-6 flex flex-col gap-5">
            {r.fit.programs.map((p, i) => (
              <li key={p.program} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-3">
                    <ProgramBadge program={p.program} />
                    <span className="flex flex-col">
                      <span className="text-sm font-semibold text-navy">{p.name}</span>
                      <span className="text-xs font-medium text-muted">{p.labelText}</span>
                    </span>
                  </span>
                  <span className="text-xl font-bold text-navy tabular-nums">{p.share}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-mist">
                  <div
                    role="img"
                    aria-label={p.sentence}
                    className={`${programBg[p.program]} h-full origin-left animate-grow rounded-full`}
                    style={{ width: `${p.share}%`, animationDelay: `${200 + i * 120}ms` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-line pt-4 text-sm text-muted">{r.fit.note}</p>
        </div>
        <p className="text-sm text-muted">
          {t("legend")}{" "}
          <span className="rounded-xs bg-teal/10 px-1.5 py-0.5 text-[0.68rem] font-bold tracking-wider text-teal-700 uppercase">
            {m.research}
          </span>{" "}
          {t("legendResearch")}{" "}
          <span className="rounded-xs bg-orange/15 px-1.5 py-0.5 text-[0.68rem] font-bold tracking-wider text-navy uppercase">
            {m.advice}
          </span>{" "}
          {t("legendAdvice")}
        </p>
      </header>

      {/* 2. Interests */}
      <Section
        id="interests"
        n={2}
        title={t("sections.interests")}
        intro={<Marked line={r.interests.intro} markers={m} />}
      >
        <p aria-hidden className="text-5xl font-bold tracking-[0.2em] text-teal">
          {r.interests.code.split("").join("·")}
        </p>
        <ul className="grid gap-4 sm:grid-cols-2">
          {r.interests.types.map((type) => (
            <li key={type.key} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className={type.inCode ? "font-bold text-navy" : "font-medium text-muted"}>
                  {type.key} · {type.name}
                </span>
                <span className="text-sm text-muted tabular-nums">{type.score}</span>
              </div>
              <ScoreBar value={type.score} strong={type.inCode} />
              {type.inCode && (
                <p className="text-sm leading-relaxed text-ink">
                  <Marked line={type.text} markers={m} />
                </p>
              )}
            </li>
          ))}
        </ul>
      </Section>

      {/* 3. Personality */}
      <Section
        id="personality"
        n={3}
        title={t("sections.personality")}
        intro={<Marked line={r.personality.intro} markers={m} />}
      >
        <ul className="grid gap-4 md:grid-cols-2">
          {r.personality.traits.map((trait) => (
            <li
              key={trait.key}
              className="flex flex-col gap-3 rounded-sm border border-line bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg">{trait.name}</h3>
                <LevelDots level={trait.level} label={trait.levelText} />
              </div>
              {trait.lines.map((line, i) => (
                <p key={i} className="leading-relaxed text-ink">
                  <Marked line={line} markers={m} />
                </p>
              ))}
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">{r.personality.provisional}</p>
      </Section>

      {/* 4. Values */}
      <Section id="values" n={4} title={t("sections.values")} intro={r.values.intro}>
        <ul className="flex flex-wrap gap-2">
          {r.values.picked.map((v) => (
            <li key={v} className="rounded-xs bg-mist px-3 py-2 font-semibold text-navy">
              {v}
            </li>
          ))}
        </ul>
        {r.values.links.map((line, i) => (
          <p key={i} className="leading-relaxed text-ink">
            <Marked line={line} markers={m} />
          </p>
        ))}
      </Section>

      {/* 5. Why these scores */}
      <Section id="why" n={5} title={t("sections.why")} intro={r.why.intro}>
        <ul className="grid gap-4 md:grid-cols-3">
          {r.why.programs.map((p) => (
            <li key={p.program} className="flex flex-col gap-3">
              <span className="flex items-center gap-2">
                <ProgramBadge program={p.program} />
                <span className="text-sm font-semibold text-navy">{p.name}</span>
              </span>
              <ul className="flex flex-col gap-1.5 text-ink">
                {p.reasons.map((reason) => (
                  <li key={reason} className="flex gap-2">
                    <span
                      aria-hidden
                      className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange"
                    />
                    {reason}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      {/* 6. Hands-on evidence */}
      <Section id="evidence" n={6} title={t("sections.evidence")} intro={r.evidence.intro}>
        {r.evidence.lines.map((line, i) => (
          <p key={i} className="max-w-2xl leading-relaxed text-ink">
            <Marked line={line} markers={m} />
          </p>
        ))}
      </Section>

      {/* 7. Three paths */}
      <Section id="paths" n={7} title={t("sections.paths")} intro={r.paths.intro}>
        <ul className="grid gap-5 lg:grid-cols-3">
          {r.paths.programs.map((p) => (
            <li
              key={p.program}
              className="relative flex flex-col gap-4 overflow-hidden rounded-sm border border-line bg-white p-6"
            >
              <span
                aria-hidden
                className={`${programBg[p.program]} absolute inset-x-0 top-0 h-1`}
              />
              <div className="flex items-center justify-between gap-3">
                <ProgramBadge program={p.program} />
                <span className="text-lg font-bold text-navy tabular-nums">{p.share}%</span>
              </div>
              <h3 className="text-xl leading-snug">{p.name}</h3>
              <p className="leading-relaxed text-ink/85">{p.about}</p>
              {p.minor && (
                <p className="text-sm">
                  <span className="font-semibold text-navy">{r.paths.areaLabel}: </span>
                  {p.minor}
                </p>
              )}
              {p.cloudNote && (
                <p className="text-sm text-ink">
                  <Marked line={p.cloudNote} markers={m} />
                </p>
              )}
              <div className="flex flex-col gap-2">
                <p className="text-sm font-semibold text-navy">{r.paths.rolesLabel}</p>
                <ul className="flex flex-col gap-1.5">
                  {p.roles.map((role) => (
                    <li key={role} className="flex gap-2 text-ink">
                      <span
                        aria-hidden
                        className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal"
                      />
                      {role}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">
          <Marked line={r.paths.rolesSource} markers={m} /> {r.paths.areasNote}
        </p>
      </Section>

      {/* 8. Open your vision */}
      <Section id="vision" n={8} title={t("sections.vision")} intro={r.vision.intro}>
        <ul className="flex flex-wrap gap-2">
          {r.vision.roles.map((role) => (
            <li
              key={role}
              className="rounded-xs border border-line bg-white px-3 py-2 font-medium text-navy"
            >
              {role}
            </li>
          ))}
        </ul>
        <p className="leading-relaxed text-ink">
          <Marked line={r.vision.startup} markers={m} />
        </p>
      </Section>

      {/* 9. Next steps */}
      <section
        aria-labelledby="next-title"
        className="-mx-5 bg-green px-5 py-10 text-white sm:-mx-8 sm:px-8"
      >
        <p className="eyebrow text-yellow">09</p>
        <h2 id="next-title" className="mt-3 text-2xl text-white sm:text-3xl">
          {r.nextSteps.title}
        </h2>
        <ol className="mt-6 flex flex-col gap-4">
          {r.nextSteps.lines.map((line, i) => (
            <li key={i} className="flex gap-4">
              <span className="text-2xl font-bold text-yellow tabular-nums">{i + 1}</span>
              <span className="pt-1 leading-relaxed text-white/90">{line.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <footer className="flex flex-col gap-6">
        <p className="max-w-2xl leading-relaxed text-ink">{r.disclaimer}</p>
        <p className="text-sm text-muted">{t("sentTo", { email: participant.email ?? "" })}</p>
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
