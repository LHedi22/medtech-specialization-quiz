"use server";

import { CURRENT_INSTRUMENT, instrumentChecksum } from "@quiz/content";
import { schema } from "@quiz/db";
import { randomInt } from "node:crypto";
import { redirect } from "@/i18n/navigation";
import { CONSENT_TEXT_VERSION } from "@/lib/consent";
import { getDb } from "@/lib/db";
import { newToken, setParticipantCookie } from "@/lib/participant";
import { allow, clientIp, RULES } from "@/lib/rate-limit";
import { StartInput, type StartState, startError } from "@/lib/start-input";

/**
 * Starts an attempt for a student without an account. There is no actor to authorize yet:
 * this action is what creates the participant, so it is rate limited per network and per email.
 */
export async function startTest(_prev: StartState, form: FormData): Promise<StartState> {
  const parsed = StartInput.safeParse({
    email: form.get("email") ?? "",
    consent: form.get("consent") ?? undefined,
    locale: form.get("locale"),
    website: form.get("website") ?? "",
    research: form.get("research") ?? undefined,
    contact: form.get("contact") ?? undefined,
  });
  if (!parsed.success) {
    const email = typeof form.get("email") === "string" ? String(form.get("email")) : "";
    return { error: startError(parsed.error), email };
  }
  const { email, locale, research, contact } = parsed.data;
  if (
    !(await allow(RULES.startPerIp, await clientIp())) ||
    !(await allow(RULES.startPerEmail, email.toLowerCase()))
  ) {
    return { error: "busy", email };
  }
  const { token, tokenHash } = newToken();

  const db = getDb();
  const instrument = CURRENT_INSTRUMENT;
  await db
    .insert(schema.instrumentVersion)
    .values({ id: instrument.version, checksum: instrumentChecksum(instrument) })
    .onConflictDoNothing();
  const [created] = await db
    .insert(schema.attempt)
    .values({
      email,
      tokenHash,
      instrumentVersionId: instrument.version,
      locale,
      seed: randomInt(1, 2 ** 31 - 1),
    })
    .returning();
  if (!created) return { error: "generic", email };
  await db.insert(schema.consent).values([
    { attemptId: created.id, kind: "test", granted: true, textVersion: CONSENT_TEXT_VERSION },
    {
      attemptId: created.id,
      kind: "research",
      granted: research === "on",
      textVersion: CONSENT_TEXT_VERSION,
    },
    {
      attemptId: created.id,
      kind: "contact",
      granted: contact === "on",
      textVersion: CONSENT_TEXT_VERSION,
    },
  ]);

  await setParticipantCookie(created.id, token);
  return redirect({ href: "/test", locale });
}
