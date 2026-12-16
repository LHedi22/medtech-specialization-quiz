"use server";

import { CURRENT_INSTRUMENT, instrumentChecksum } from "@quiz/content";
import { schema } from "@quiz/db";
import { desc, eq } from "drizzle-orm";
import { randomInt } from "node:crypto";
import { redirect } from "@/i18n/navigation";
import { authorize } from "@/lib/authz";
import { CONSENT_KINDS } from "@/lib/consent";
import { getDb } from "@/lib/db";
import {
  getParticipant,
  newToken,
  participantActor,
  setParticipantCookie,
} from "@/lib/participant";

/**
 * Starts a new sitting for the same person after a finished one. The old attempt stays, the
 * new one is marked as not the first, and the consent choices carry over unchanged.
 */
export async function retake(form: FormData): Promise<void> {
  // Server actions cannot read the route's locale, so the form sends it.
  const locale = form.get("locale") === "fr" ? "fr" : "en";
  const participant = await getParticipant();
  const actor = participantActor(participant);
  if (!participant || !authorize(actor, "test:take")) return redirect({ href: "/start", locale });
  if (participant.status === "in_progress") return redirect({ href: "/test", locale });

  const db = getDb();
  const consents = await db
    .select({
      kind: schema.consent.kind,
      granted: schema.consent.granted,
      textVersion: schema.consent.textVersion,
    })
    .from(schema.consent)
    .where(eq(schema.consent.attemptId, participant.id))
    .orderBy(desc(schema.consent.at));
  const latest = CONSENT_KINDS.map((k) => consents.find((c) => c.kind === k)).filter(
    (c) => c !== undefined,
  );
  if (!latest.some((c) => c.kind === "test" && c.granted)) {
    return redirect({ href: "/start", locale });
  }

  const instrument = CURRENT_INSTRUMENT;
  await db
    .insert(schema.instrumentVersion)
    .values({ id: instrument.version, checksum: instrumentChecksum(instrument) })
    .onConflictDoNothing();
  const { token, tokenHash } = newToken();
  const [created] = await db
    .insert(schema.attempt)
    .values({
      email: participant.email,
      tokenHash,
      instrumentVersionId: instrument.version,
      locale,
      seed: randomInt(1, 2 ** 31 - 1),
      isFirst: false,
    })
    .returning();
  if (!created) return redirect({ href: "/test/done", locale });
  await db.insert(schema.consent).values(latest.map((c) => ({ ...c, attemptId: created.id })));
  await setParticipantCookie(created.id, token);
  return redirect({ href: "/test", locale });
}
