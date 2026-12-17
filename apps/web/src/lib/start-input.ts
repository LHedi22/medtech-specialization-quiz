import { z } from "zod";

/** What the start form sends. Shared by the server action and its tests. */
export const StartInput = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email({ pattern: z.regexes.html5Email }))
    // Catch typos like "name@gmail" or a local part over 64 characters: the report would never arrive.
    .refine((e) => {
      const [local = "", domain = ""] = e.split("@");
      return local.length <= 64 && /\.[a-z0-9-]{2,}$/i.test(domain);
    }),
  consent: z.literal("on"),
  // Optional: anonymous research use, and being contacted once in a year for the follow-up.
  research: z.enum(["on", "off"]).default("off"),
  contact: z.enum(["on", "off"]).default("off"),
  locale: z.enum(["en", "fr"]),
  // Honeypot: hidden from people, filled in by simple bots.
  website: z.string().max(0).optional().or(z.literal("")),
});
export type StartInput = z.infer<typeof StartInput>;

export type StartState = {
  error?: "email" | "consent" | "generic" | "busy" | "emailBusy";
  email?: string;
};

/** Maps the first validation problem to a message key the form can show. */
export function startError(error: z.ZodError): NonNullable<StartState["error"]> {
  const field = error.issues[0]?.path[0];
  if (field === "email") return "email";
  if (field === "consent") return "consent";
  return "generic";
}
