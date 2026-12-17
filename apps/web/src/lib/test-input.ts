import { z } from "zod";

/** Largest batch the client may send in one save. */
export const MAX_BATCH = 20;
/** A full sitting is about 16 minutes; anything over 6 hours of active time is not real. */
const MAX_ACTIVE_MS = 6 * 60 * 60 * 1000;

export const SaveInput = z.object({
  answers: z
    .array(
      z.object({
        itemId: z.string().regex(/^[a-z]\.[A-Za-z0-9]+$/),
        value: z.unknown(),
        responseMs: z.number().int().min(0).max(MAX_ACTIVE_MS).optional(),
      }),
    )
    .min(1)
    .max(MAX_BATCH),
  activeMs: z.number().int().min(0).max(MAX_ACTIVE_MS),
});
export type SaveInput = z.infer<typeof SaveInput>;

export const SubmitInput = z.object({ activeMs: z.number().int().min(0).max(MAX_ACTIVE_MS) });

export type SaveResult =
  { ok: true } | { ok: false; error: "forbidden" | "invalid" | "closed" | "busy" };
export type SubmitResult =
  | { ok: true }
  | {
      ok: false;
      error: "forbidden" | "invalid" | "closed" | "incomplete" | "busy";
      missing?: string[];
    };
