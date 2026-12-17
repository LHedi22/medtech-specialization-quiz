"use server";

import { instrumentByVersion, isValidAnswer } from "@quiz/content";
import { schema } from "@quiz/db";
import { and, eq, sql } from "drizzle-orm";
import { after } from "next/server";
import { authorize } from "@/lib/authz";
import { getDb } from "@/lib/db";
import { getAnswers, getParticipant, participantActor } from "@/lib/participant";
import { allow, RULES } from "@/lib/rate-limit";
import { emailReport } from "@/lib/report-email";
import { getOrCreateResult } from "@/lib/results";
import { SaveInput, type SaveResult, SubmitInput, type SubmitResult } from "@/lib/test-input";

/** Saves a batch of answers. Answers are never logged. */
export async function saveAnswers(input: SaveInput): Promise<SaveResult> {
  const participant = await getParticipant();
  if (!authorize(participantActor(participant), "test:take") || !participant) {
    return { ok: false, error: "forbidden" };
  }
  if (participant.status !== "in_progress") return { ok: false, error: "closed" };
  if (!(await allow(RULES.save, participant.id))) return { ok: false, error: "busy" };
  const parsed = SaveInput.safeParse(input);
  const instrument = instrumentByVersion(participant.instrumentVersionId);
  if (!parsed.success || !instrument) return { ok: false, error: "invalid" };

  const byId = new Map(instrument.items.map((i) => [i.id, i]));
  for (const a of parsed.data.answers) {
    const item = byId.get(a.itemId);
    if (!item || !isValidAnswer(item, a.value)) return { ok: false, error: "invalid" };
  }

  const db = getDb();
  try {
    await upsertAnswers(db, participant.id, parsed.data);
  } catch {
    // Driver errors carry the query parameters (answers): never let them reach logs or Sentry.
    throw new Error("saving answers failed");
  }
  return { ok: true };
}

async function upsertAnswers(db: ReturnType<typeof getDb>, attemptId: string, data: SaveInput) {
  await db
    .insert(schema.answer)
    .values(
      data.answers.map((a) => ({
        attemptId,
        itemId: a.itemId,
        value: a.value as object,
        responseMs: a.responseMs,
      })),
    )
    .onConflictDoUpdate({
      target: [schema.answer.attemptId, schema.answer.itemId],
      set: {
        value: sql`excluded.value`,
        responseMs: sql`excluded.response_ms`,
        revision: sql`${schema.answer.revision} + 1`,
        answeredAt: sql`now()`,
      },
    });
  await db
    .update(schema.attempt)
    .set({ activeMs: sql`greatest(${schema.attempt.activeMs}, ${data.activeMs})` })
    .where(eq(schema.attempt.id, attemptId));
}

/** Closes the attempt once every item has an answer. Scoring reads the saved answers. */
export async function submitTest(input: {
  activeMs: number;
  locale?: "en" | "fr";
}): Promise<SubmitResult> {
  const participant = await getParticipant();
  if (!authorize(participantActor(participant), "test:take") || !participant) {
    return { ok: false, error: "forbidden" };
  }
  if (participant.status !== "in_progress") return { ok: false, error: "closed" };
  if (!(await allow(RULES.submit, participant.id))) return { ok: false, error: "busy" };
  const parsed = SubmitInput.safeParse(input);
  const instrument = instrumentByVersion(participant.instrumentVersionId);
  if (!parsed.success || !instrument) return { ok: false, error: "invalid" };

  const answers = await getAnswers(participant.id);
  const missing = instrument.items.filter((i) => !(i.id in answers)).map((i) => i.id);
  if (missing.length > 0) return { ok: false, error: "incomplete", missing };

  const closed = await getDb()
    .update(schema.attempt)
    .set({
      status: "submitted",
      submittedAt: new Date(),
      activeMs: sql`greatest(${schema.attempt.activeMs}, ${parsed.data.activeMs})`,
      ...(parsed.data.locale ? { locale: parsed.data.locale } : {}),
    })
    .where(and(eq(schema.attempt.id, participant.id), eq(schema.attempt.status, "in_progress")))
    .returning();
  const locale = parsed.data.locale ?? participant.locale;
  // Score now, so the report opens instantly and stays fixed even if the model changes later.
  await getOrCreateResult({ ...participant, locale, status: "submitted" });
  // Email the report once, after the response is sent. A failed email never fails the submit.
  if (closed.length > 0) {
    after(() =>
      emailReport({ ...participant, locale, status: "submitted" }).catch(() => {
        console.error("report email failed");
      }),
    );
  }
  return { ok: true };
}
