"use server";

import { CURRENT_INSTRUMENT, instrumentChecksum } from "@quiz/content";
import { schema } from "@quiz/db";
import { randomInt } from "node:crypto";
import { redirect } from "@/i18n/navigation";
import { getDb } from "@/lib/db";
import { newToken, setParticipantCookie } from "@/lib/participant";
import { StartInput, type StartState, startError } from "@/lib/start-input";

/** Version of the consent text shown on the start page. Bump when the wording changes. */
const CONSENT_TEXT_VERSION = "2026-12-start-v1";

/**
 * Starts an attempt for a student without an account. There is no actor to authorize yet:
 * this action is what creates the participant. Per-IP rate limits arrive with Upstash in phase 3.
 */
export async function startTest(_prev: StartState, form: FormData): Promise<StartState> {
  const parsed = StartInput.safeParse({
    email: form.get("email") ?? "",
    consent: form.get("consent") ?? undefined,
    locale: form.get("locale"),
    website: form.get("website") ?? "",
  });
  if (!parsed.success) {
    const email = typeof form.get("email") === "string" ? String(form.get("email")) : "";
    return { error: startError(parsed.error), email };
  }
  const { email, locale } = parsed.data;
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
  await db.insert(schema.consent).values({
    attemptId: created.id,
    kind: "test",
    granted: true,
    textVersion: CONSENT_TEXT_VERSION,
  });

  await setParticipantCookie(created.id, token);
  return redirect({ href: "/test", locale });
}
