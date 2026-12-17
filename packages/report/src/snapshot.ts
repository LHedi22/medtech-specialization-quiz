import { z } from "zod";

const PROGRAM = z.enum(["SE", "CSE", "RE"]);
const LEVEL = z.enum(["low", "mid", "high"]);
const MINOR = z.enum(["AI", "Cyber", "Robotics", "Cloud"]);
const Pct = z.number().int().min(0).max(100);
const Score = z.number().min(0).max(100);

/**
 * Everything the report needs, as data and keys only (no text), so it can be stored once,
 * never changes, and renders in either language. Validated before it is saved.
 */
export const ReportSnapshot = z.object({
  schema: z.literal(1),
  versions: z.object({
    instrument: z.string(),
    model: z.string(),
    bank: z.string(),
    occupations: z.string(),
  }),
  fit: z.object({
    ranking: z.array(PROGRAM).length(3),
    shares: z.object({ SE: Pct, CSE: Pct, RE: Pct }),
    intervals: z.object({
      SE: z.tuple([Score, Score]),
      CSE: z.tuple([Score, Score]),
      RE: z.tuple([Score, Score]),
    }),
    labels: z.object({
      SE: z.enum(["strong", "good", "possible"]),
      CSE: z.enum(["strong", "good", "possible"]),
      RE: z.enum(["strong", "good", "possible"]),
    }),
    lead: z.enum(["clear", "closeCall", "flat", "lowInterest"]),
    interest: z.object({ score: Score, level: z.enum(["low", "medium", "high"]) }),
  }),
  riasec: z.object({
    code: z.string().regex(/^[RIASEC]{3}$/),
    scores: z.object({ R: Score, I: Score, A: Score, S: Score, E: Score, C: Score }),
  }),
  personality: z.object({
    O: z.object({ score: Score, level: LEVEL }),
    C: z.object({ score: Score, level: LEVEL }),
    E: z.object({ score: Score, level: LEVEL }),
    A: z.object({ score: Score, level: LEVEL }),
    /** Emotional stability, i.e. 100 minus the IPIP neuroticism-keyed score. */
    S: z.object({ score: Score, level: LEVEL }),
  }),
  values: z.array(
    z.object({ itemId: z.string(), optionId: z.string(), program: PROGRAM.nullable() }),
  ),
  why: z.object({ SE: z.array(z.string()), CSE: z.array(z.string()), RE: z.array(z.string()) }),
  evidence: z.object({
    kind: z.enum(["agrees", "differs", "nothing", "mixed"]),
    program: PROGRAM.nullable(),
    untried: z.array(PROGRAM),
  }),
  paths: z
    .array(
      z.object({
        program: PROGRAM,
        minor: MINOR.nullable(),
        cloudNote: z.boolean(),
        roles: z.array(z.string()),
      }),
    )
    .length(3),
  vision: z.array(z.string()),
  nextSteps: z.array(
    z.object({
      key: z.enum(["advisor", "advisorGeneral", "student", "infoSession", "tryProject"]),
      program: PROGRAM.optional(),
    }),
  ),
  flags: z.array(z.enum(["too_fast", "straight_lining", "incomplete"])),
});
export type ReportSnapshot = z.infer<typeof ReportSnapshot>;
