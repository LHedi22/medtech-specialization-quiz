import "server-only";
import { schema } from "@quiz/db";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { flows, summarize, topOf } from "@/lib/stats-summary";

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

/** Recommended top pick against the registrar's imported choice, matched by email. */
export async function cohortFlows() {
  const rows = await getDb()
    .select({ shares: schema.result.shares, chosen: schema.programChoice.program })
    .from(schema.attempt)
    .innerJoin(schema.result, eq(schema.result.attemptId, schema.attempt.id))
    .innerJoin(
      schema.programChoice,
      eq(schema.programChoice.email, sql`lower(${schema.attempt.email})`),
    )
    .where(and(eq(schema.attempt.isFirst, true)));
  return flows(
    rows.flatMap((r) => {
      const recommended = topOf(r.shares);
      return recommended ? [{ recommended, chosen: r.chosen }] : [];
    }),
  );
}
