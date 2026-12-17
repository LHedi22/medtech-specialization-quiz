import "server-only";
import { schema } from "@quiz/db";
import { and, between, eq, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { getDb } from "./db";

/** Retention periods from docs/design.md ("Security and privacy"). */
export const RETENTION = {
  abandonedDays: 30, // unfinished sittings; the attempt cookie also lasts 30 days
  identifiedDays: 730, // identified answers: 2 years
  auditDays: 1095, // audit log: 3 years
} as const;

const DAY = 86_400_000;

/**
 * True when the attempt's latest consent of this kind is a grant. The outer column is written
 * out as "attempt"."id": in a select list Drizzle drops the table name, and a bare "id" would
 * bind to the consent row's own id inside the subquery.
 */
const latestGranted = (kind: "research" | "contact") => sql<boolean>`coalesce((
  select c.granted from ${schema.consent} c
  where c.attempt_id = "attempt"."id" and c.kind = ${kind}
  order by c.at desc limit 1
), false)`;

/**
 * Applies the retention rules once. Safe to run any number of times.
 * - unfinished sittings older than 30 days are deleted;
 * - finished sittings older than 2 years are deleted, unless the student agreed to research,
 *   in which case the email, browser token and advisor shares are removed and the answers stay;
 * - audit log rows older than 3 years are deleted.
 * Returns counts only, never ids or emails.
 */
export async function applyRetention(now = new Date()) {
  const db = getDb();
  const abandonedBefore = new Date(now.getTime() - RETENTION.abandonedDays * DAY);
  const identifiedBefore = new Date(now.getTime() - RETENTION.identifiedDays * DAY);
  const auditBefore = new Date(now.getTime() - RETENTION.auditDays * DAY);

  const abandoned = await db
    .delete(schema.attempt)
    .where(
      and(eq(schema.attempt.status, "in_progress"), lt(schema.attempt.startedAt, abandonedBefore)),
    )
    .returning();

  const old = await db
    .select({ id: schema.attempt.id, research: latestGranted("research") })
    .from(schema.attempt)
    .where(
      and(
        sql`${schema.attempt.status} <> 'in_progress'`,
        sql`coalesce(${schema.attempt.submittedAt}, ${schema.attempt.startedAt}) < ${identifiedBefore.toISOString()}`,
        // already de-identified rows have no email and no token left to remove
        sql`(${schema.attempt.email} is not null or ${schema.attempt.tokenHash} is not null)`,
      ),
    );
  const keep = old.filter((a) => a.research).map((a) => a.id);
  const drop = old.filter((a) => !a.research).map((a) => a.id);

  if (drop.length) await db.delete(schema.attempt).where(inArray(schema.attempt.id, drop));
  if (keep.length) {
    await db.transaction(async (tx) => {
      await tx
        .update(schema.attempt)
        .set({ email: null, tokenHash: null, userId: null })
        .where(inArray(schema.attempt.id, keep));
      await tx.delete(schema.shareGrant).where(inArray(schema.shareGrant.attemptId, keep));
      await tx.delete(schema.followup).where(inArray(schema.followup.attemptId, keep));
    });
  }

  const audit = await db
    .delete(schema.auditLog)
    .where(and(isNotNull(schema.auditLog.at), lt(schema.auditLog.at, auditBefore)))
    .returning();

  const choices = await db
    .delete(schema.programChoice)
    .where(lt(schema.programChoice.importedAt, identifiedBefore))
    .returning();

  return {
    abandonedDeleted: abandoned.length,
    expiredDeleted: drop.length,
    deidentified: keep.length,
    auditDeleted: audit.length,
    choicesDeleted: choices.length,
  };
}

/**
 * Finished attempts due for the one-year follow-up: contact consent still granted, submitted
 * 365 to 395 days ago, email known, no follow-up sent yet. Only the newest attempt per email.
 */
export async function dueFollowups(now = new Date(), limit = 200) {
  const from = new Date(now.getTime() - 395 * DAY);
  const to = new Date(now.getTime() - 365 * DAY);
  const rows = await getDb()
    .selectDistinctOn([schema.attempt.email], {
      id: schema.attempt.id,
      email: schema.attempt.email,
      locale: schema.attempt.locale,
    })
    .from(schema.attempt)
    .leftJoin(schema.followup, eq(schema.followup.attemptId, schema.attempt.id))
    .where(
      and(
        isNotNull(schema.attempt.email),
        isNotNull(schema.attempt.submittedAt),
        between(schema.attempt.submittedAt, from, to),
        sql`${schema.followup.attemptId} is null`,
        latestGranted("contact"),
        // never write twice to the same address
        sql`not exists (
          select 1 from ${schema.followup} f join ${schema.attempt} a2 on a2.id = f.attempt_id
          where a2.email = "attempt"."email"
        )`,
      ),
    )
    .orderBy(schema.attempt.email, sql`${schema.attempt.submittedAt} desc`)
    .limit(limit);
  return rows.filter((r): r is typeof r & { email: string } => r.email !== null);
}
