import type { Instrument, Occupations, ReportBank, Sentence } from "@quiz/content";
import type { Program } from "@quiz/engine";
import type { ReportSnapshot } from "./snapshot";

export type Locale = "en" | "fr";
export type Marker = "research" | "advice";
/** One sentence, ready to show: text plus its research/advice marker, if any. */
export type Line = { text: string; marker?: Marker };

export type ReportView = ReturnType<typeof renderReport>;

const RIASEC = ["R", "I", "A", "S", "E", "C"] as const;
const TRAITS = ["O", "C", "E", "A", "S"] as const;

/** Program names come from the app's message files, so the report and the UI never disagree. */
export type ProgramNames = Record<Program, string>;

export function renderReport(
  snap: ReportSnapshot,
  ctx: {
    bank: ReportBank;
    occupations: Occupations;
    instrument: Instrument;
    locale: Locale;
    programNames: ProgramNames;
  },
) {
  const { bank, occupations, instrument, locale, programNames: names } = ctx;
  const fill = (s: Sentence, slots: Record<string, string | number> = {}): Line => ({
    text: s[locale].replace(/\{(\w+)\}/g, (_, k: string) => String(slots[k] ?? `{${k}}`)),
    marker: s.marker,
  });
  const t = (s: Sentence) => s[locale];
  const [top, second] = snap.fit.ranking as [Program, Program, Program];
  const occ = (id: string) => occupations.occupations.find((o) => o.id === id);

  const lead: Line[] =
    snap.fit.lead === "clear"
      ? [
          fill(bank.fit.lead.clear, { top: names[top] }),
          ...(snap.fit.labels[second] !== "possible"
            ? [fill(bank.fit.lead.second, { second: names[second] })]
            : []),
        ]
      : [fill(bank.fit.lead[snap.fit.lead], { top: names[top], second: names[second] })];

  const option = (itemId: string, optionId: string) => {
    const item = instrument.items.find((i) => i.id === itemId);
    const o = item && "options" in item ? item.options?.find((x) => x.id === optionId) : undefined;
    return o ? o.text[locale] : optionId;
  };

  const valuePrograms = [...new Set(snap.values.map((v) => v.program).filter((p) => p !== null))];

  return {
    locale,
    versions: snap.versions,
    /** Typography: French puts a (narrow) no-break space before ":" and "%". */
    colon: locale === "fr" ? "\u00a0: " : ": ",
    percent: locale === "fr" ? "\u202f%" : "%",
    /** Answered too fast or all the same way: the scores may not describe the student. */
    lowQuality: snap.flags.some((f) => f === "too_fast" || f === "straight_lining"),
    markers: { research: t(bank.markers.research), advice: t(bank.markers.advice) },
    fit: {
      lead,
      interest: {
        label: t(bank.fit.interest.label),
        level: snap.fit.interest.level,
        text: t(bank.fit.interest[snap.fit.interest.level]),
      },
      programs: snap.fit.ranking.map((p) => ({
        program: p,
        name: names[p],
        share: snap.fit.shares[p],
        label: snap.fit.labels[p],
        labelText: t(bank.fit.labels[snap.fit.labels[p]]),
        sentence: fill(bank.fit.share, { share: snap.fit.shares[p], program: names[p] }).text,
      })),
      note: t(bank.fit.notChance),
    },
    interests: {
      intro: fill(bank.riasec.intro, { code: snap.riasec.code.split("").join("-") }),
      code: snap.riasec.code,
      types: RIASEC.map((k) => ({
        key: k,
        name: t(bank.riasec.types[k].name),
        score: Math.round(snap.riasec.scores[k]),
        inCode: snap.riasec.code.includes(k),
        text: fill(bank.riasec.types[k].text),
      })).sort((a, b) => b.score - a.score || RIASEC.indexOf(a.key) - RIASEC.indexOf(b.key)),
    },
    personality: {
      intro: fill(bank.personality.intro),
      provisional: t(bank.personality.provisional),
      traits: TRAITS.map((k) => {
        const { score, level } = snap.personality[k];
        return {
          key: k,
          name: t(bank.personality.traits[k].name),
          score: Math.round(score),
          level,
          levelText: t(bank.personality.levels[level]),
          lines: bank.personality.traits[k][level].map((s) => fill(s)),
        };
      }),
    },
    values: {
      intro: t(bank.values.intro),
      picked: snap.values.map((v) => option(v.itemId, v.optionId)),
      links:
        valuePrograms.length > 0
          ? valuePrograms.map((p) => fill(bank.values.programLink[p]))
          : [fill(bank.values.neutral)],
    },
    why: {
      intro: t(bank.why.intro),
      programs: snap.fit.ranking.map((p) => ({
        program: p,
        name: names[p],
        reasons:
          snap.why[p].length > 0
            ? snap.why[p].map((f) => t(bank.why.features[f] ?? bank.why.none))
            : [t(bank.why.none)],
      })),
    },
    evidence: {
      intro: t(bank.evidence.intro),
      lines: [
        ...(snap.evidence.kind === "agrees" && snap.evidence.program
          ? [fill(bank.evidence.agrees, { program: names[snap.evidence.program] })]
          : []),
        ...(snap.evidence.kind === "differs" && snap.evidence.program
          ? [
              fill(bank.evidence.differs, {
                experience: names[snap.evidence.program],
                top: names[top],
              }),
            ]
          : []),
        ...(snap.evidence.kind === "nothing" ? [fill(bank.evidence.nothing)] : []),
        ...snap.evidence.untried.map((p) => fill(bank.evidence.untried[p])),
      ],
    },
    paths: {
      intro: t(bank.paths.intro),
      areaLabel: t(bank.paths.areaLabel),
      areasNote: t(bank.paths.areasNote),
      rolesLabel: t(bank.paths.rolesLabel),
      rolesSource: fill(bank.paths.rolesSource),
      programs: snap.paths.map((path) => ({
        program: path.program,
        name: names[path.program],
        share: snap.fit.shares[path.program],
        about: t(bank.paths.about[path.program]),
        minor: path.minor ? t(bank.paths.minors[path.minor]) : null,
        cloudNote: path.cloudNote ? fill(bank.paths.cloudSoftware) : null,
        roles: path.roles.map((id) => occ(id)?.title[locale] ?? id),
      })),
    },
    vision: {
      intro: t(bank.vision.intro),
      roles: snap.vision.map((id) => occ(id)?.title[locale] ?? id),
      startup: fill(bank.vision.startup),
    },
    nextSteps: {
      title: t(bank.nextSteps.intro),
      lines: snap.nextSteps.map((s) =>
        fill(bank.nextSteps[s.key], { program: s.program ? names[s.program] : "" }),
      ),
    },
    disclaimer: t(bank.disclaimer),
  };
}
