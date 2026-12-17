import "server-only";
import { schema } from "@quiz/db";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { summarize } from "@/lib/stats-summary";

/**
 * Cohort overview for the dean. Reads only status, timing, shares and ratings: never emails,
 * answers or report text. Small groups are hidden in summarize().
 */
export async function cohortSummary() {
  const rows = await getDb()
    .select({
      status: schema.attempt.status,
      activeMs: schema.attempt.activeMs,
      startedAt: schema.attempt.startedAt,
      shares: schema.result.shares,
      helpful: schema.reportFeedback.helpful,
    })
    .from(schema.attempt)
    .leftJoin(schema.result, eq(schema.result.attemptId, schema.attempt.id))
    .leftJoin(schema.reportFeedback, eq(schema.reportFeedback.attemptId, schema.attempt.id))
    .where(eq(schema.attempt.isFirst, true));
  return summarize(rows);
}
