import { z } from "zod";

/** What the start form sends. Shared by the server action and its tests. */
export const StartInput = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email({ pattern: z.regexes.html5Email })),
  consent: z.literal("on"),
  // Optional: anonymous research use, and being contacted once in a year for the follow-up.
  research: z.enum(["on", "off"]).default("off"),
  contact: z.enum(["on", "off"]).default("off"),
  locale: z.enum(["en", "fr"]),
  // Honeypot: hidden from people, filled in by simple bots.
  website: z.string().max(0).optional().or(z.literal("")),
});
export type StartInput = z.infer<typeof StartInput>;

export type StartState = { error?: "email" | "consent" | "generic" | "busy"; email?: string };

/** Maps the first validation problem to a message key the form can show. */
export function startError(error: z.ZodError): NonNullable<StartState["error"]> {
  const field = error.issues[0]?.path[0];
  if (field === "email") return "email";
  if (field === "consent") return "consent";
  return "generic";
}
