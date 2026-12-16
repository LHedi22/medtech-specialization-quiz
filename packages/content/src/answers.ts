import { z } from "zod";
import type { Item } from "./schema";

const likert = z.number().int().min(1).max(5);

/**
 * The answer shape each item accepts. The server validates every saved answer with this,
 * so a client can never store a value the engine would misread.
 */
export function answerSchema(item: Item): z.ZodType {
  const ids = "options" in item && item.options ? item.options.map((o) => o.id) : [];
  const optionId = z.string().refine((v) => ids.includes(v), "unknown option");
  const distinct = (xs: string[]) => new Set(xs).size === xs.length;

  switch (item.format) {
    case "tri":
      return z.union([z.literal(0), z.literal(1), z.literal(2)]);
    case "likert5":
    case "scale5":
      return likert;
    case "pick1":
    case "select":
      return optionId;
    case "pick2":
      return z.array(optionId).length(2).refine(distinct, "duplicate option");
    case "multi":
      return z.array(optionId).max(ids.length).refine(distinct, "duplicate option");
    case "rate_set":
      return z
        .record(z.string(), likert)
        .refine(
          (r) => Object.keys(r).length === ids.length && ids.every((id) => id in r),
          "rate every option",
        );
  }
}

export function isValidAnswer(item: Item, value: unknown): boolean {
  return answerSchema(item).safeParse(value).success;
}
