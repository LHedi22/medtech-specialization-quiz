import { z } from "zod";
import { Localized } from "./schema";

/** A pre-written report sentence. `marker` says whether it rests on research or is advice. */
export const Sentence = Localized.extend({ marker: z.enum(["research", "advice"]).optional() });
export type Sentence = z.infer<typeof Sentence>;

const Levels = z.object({ low: Sentence, mid: Sentence, high: Sentence });
const P = <T extends z.ZodType>(t: T) => z.object({ SE: t, CSE: t, RE: t });
const TRAIT = z.object({
  name: Sentence,
  low: z.array(Sentence).min(1),
  mid: z.array(Sentence).min(1),
  high: z.array(Sentence).min(1),
});

export const ReportBank = z.object({
  version: z.string(),
  status: z.enum(["draft", "validated", "live", "retired"]),
  notes: z.string().optional(),
  fit: z.object({
    thresholds: z.object({ strong: z.number(), good: z.number() }),
    labels: z.object({ strong: Sentence, good: Sentence, possible: Sentence }),
    share: Sentence,
    lead: z.object({
      clear: Sentence,
      second: Sentence,
      closeCall: Sentence,
      flat: Sentence,
      lowInterest: Sentence,
    }),
    interest: z.object({ label: Sentence, low: Sentence, medium: Sentence, high: Sentence }),
    notChance: Sentence,
  }),
  riasec: z.object({
    intro: Sentence,
    types: z.object(
      Object.fromEntries(
        ["R", "I", "A", "S", "E", "C"].map((k) => [
          k,
          z.object({ name: Sentence, text: Sentence }),
        ]),
      ) as Record<
        "R" | "I" | "A" | "S" | "E" | "C",
        z.ZodObject<{ name: typeof Sentence; text: typeof Sentence }>
      >,
    ),
    strongest: Sentence,
    levels: Levels,
  }),
  personality: z.object({
    intro: Sentence,
    levels: Levels,
    provisional: Sentence,
    traits: z.object({ O: TRAIT, C: TRAIT, E: TRAIT, A: TRAIT, S: TRAIT }),
  }),
  values: z.object({ intro: Sentence, programLink: P(Sentence), neutral: Sentence }),
  why: z.object({ intro: Sentence, features: z.record(z.string(), Sentence), none: Sentence }),
  evidence: z.object({
    intro: Sentence,
    agrees: Sentence,
    differs: Sentence,
    untried: P(Sentence),
    nothing: Sentence,
  }),
  paths: z.object({
    intro: Sentence,
    about: P(Sentence),
    minors: z.object({ AI: Sentence, Cyber: Sentence, Robotics: Sentence, Cloud: Sentence }),
    areaLabel: Sentence,
    areasNote: Sentence,
    cloudSoftware: Sentence,
    rolesLabel: Sentence,
    rolesSource: Sentence,
  }),
  vision: z.object({ intro: Sentence, startup: Sentence }),
  nextSteps: z.object({
    intro: Sentence,
    advisor: Sentence,
    advisorGeneral: Sentence,
    student: Sentence,
    infoSession: Sentence,
    tryProject: Sentence,
  }),
  disclaimer: Sentence,
  markers: z.object({ research: Sentence, advice: Sentence }),
});
export type ReportBank = z.infer<typeof ReportBank>;

const Score = z.number().min(0).max(100);
export const Occupation = z.object({
  id: z.string(),
  onet: z.string(),
  code: z.string().regex(/^[RIASEC]{3}$/),
  profile: z.object({ R: Score, I: Score, A: Score, S: Score, E: Score, C: Score }),
  programs: z.array(z.enum(["SE", "CSE", "RE"])).min(1),
  minor: z.enum(["AI", "Cyber", "Robotics", "Cloud"]).optional(),
  cross: z.boolean(),
  title: Localized,
});
export type Occupation = z.infer<typeof Occupation>;
export const Occupations = z.object({
  version: z.string(),
  status: z.enum(["draft", "validated", "live", "retired"]),
  notes: z.string().optional(),
  occupations: z.array(Occupation).min(1),
});
export type Occupations = z.infer<typeof Occupations>;
