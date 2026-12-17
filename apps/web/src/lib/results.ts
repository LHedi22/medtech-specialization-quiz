import "server-only";
import {
  CURRENT_MODEL,
  CURRENT_OCCUPATIONS,
  CURRENT_REPORT_BANK,
  instrumentByVersion,
} from "@quiz/content";
import { schema } from "@quiz/db";
import { type Answers, score } from "@quiz/engine";
import { buildReport, ReportSnapshot } from "@quiz/report";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "./db";
import { getAnswers, type Participant } from "./participant";

/**
 * Scores a submitted attempt once and stores the report snapshot. Results are immutable:
 * a second call returns the stored one, so a model change never rewrites an old report.
 */
export async function getOrCreateResult(participant: Participant): Promise<ReportSnapshot | null> {
  if (participant.status === "in_progress") return null;
  const db = getDb();
  const [stored] = await db
    .select({ snapshot: schema.result.snapshot })
    .from(schema.result)
    .where(eq(schema.result.attemptId, participant.id))
    .limit(1);
  if (stored) return ReportSnapshot.parse(stored.snapshot);

  const instrument = instrumentByVersion(participant.instrumentVersionId);
  if (!instrument) return null;
  const answers = (await getAnswers(participant.id)) as Answers;
  const result = score(
    instrument,
    { answers, activeMs: participant.activeMs, seed: participant.seed },
    CURRENT_MODEL,
  );
  const snapshot = buildReport({
    instrument,
    answers,
    result,
    bank: CURRENT_REPORT_BANK,
    occupations: CURRENT_OCCUPATIONS,
  });
  await db
    .insert(schema.result)
    .values({
      attemptId: participant.id,
      modelVersion: result.modelVersion,
      shares: snapshot.fit.shares,
      snapshot,
      flags: result.flags,
    })
    .onConflictDoNothing();
  await db
    .update(schema.attempt)
    .set({ status: result.flags.length > 0 ? "flagged" : "scored" })
    .where(and(eq(schema.attempt.id, participant.id), ne(schema.attempt.status, "in_progress")));
  return snapshot;
}
