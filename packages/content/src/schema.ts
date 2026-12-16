import { z } from "zod";

export const LOCALES = ["en", "fr"] as const;
export const Localized = z.object({ en: z.string().min(1), fr: z.string().min(1) });
export type Localized = z.infer<typeof Localized>;

const PROGRAM = z.enum(["SE", "CSE", "RE"]);
const RIASEC = z.enum(["R", "I", "A", "S", "E", "C"]);
const MINOR = z.enum(["AI", "Cyber", "Robotics", "Cloud"]);
const TAG = z.union([PROGRAM, RIASEC]);

const Option = z.object({ id: z.string().min(1), text: Localized, tags: z.array(TAG).optional() });
const TaggedOption = Option.extend({ tags: z.array(TAG) });

const base = {
  id: z.string().regex(/^[a-z]\.[A-Za-z0-9]+$/),
  text: Localized,
  draftNote: z.string().optional(),
};

export const Item = z.discriminatedUnion("part", [
  z.object({
    ...base,
    part: z.literal("profile"),
    format: z.enum(["select", "pick1", "scale5"]),
    options: z.array(Option).optional(),
    anchors: Localized.optional(),
  }),
  z.object({
    ...base,
    part: z.literal("interests"),
    format: z.literal("tri"),
    scale: z.union([
      z.object({ riasec: RIASEC }),
      z.object({ area: PROGRAM }),
      z.object({ minor: MINOR }),
    ]),
  }),
  z.object({
    ...base,
    part: z.literal("scenarios"),
    format: z.enum(["pick1", "rate_set"]),
    options: z.array(TaggedOption).min(2),
  }),
  z.object({
    ...base,
    part: z.literal("values"),
    format: z.literal("pick2"),
    options: z.array(TaggedOption).min(3),
  }),
  z.object({
    ...base,
    part: z.literal("experience"),
    format: z.enum(["multi", "pick1", "rate_set"]),
    options: z.array(TaggedOption),
  }),
  z.object({
    ...base,
    part: z.literal("personality"),
    format: z.literal("likert5"),
    trait: z.enum(["E", "A", "C", "N", "O"]),
    reverse: z.boolean(),
  }),
]);
export type Item = z.infer<typeof Item>;

export const Instrument = z.object({
  version: z.string().regex(/^\d+\.\d+\.\d+(-[a-z0-9.]+)?$/),
  status: z.enum(["draft", "validated", "live", "retired"]),
  notes: z.string().optional(),
  scales: z.record(z.string(), z.object({ options: z.array(Localized) })),
  parts: z.array(z.object({ id: z.string(), title: Localized, prompt: Localized.optional() })),
  items: z.array(Item),
});
export type Instrument = z.infer<typeof Instrument>;
