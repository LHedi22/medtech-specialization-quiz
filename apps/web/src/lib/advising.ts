import "server-only";
import { schema } from "@quiz/db";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import type { Participant } from "@/lib/participant";

/** Reports students actively share with this advisor, newest first. No answers, no snapshot. */
export async function listSharedWith(advisorId: string) {
  return getDb()
    .select({
      grantId: schema.shareGrant.id,
      scope: schema.shareGrant.scope,
      sharedAt: schema.shareGrant.createdAt,
      email: schema.attempt.email,
      shares: schema.result.shares,
    })
    .from(schema.shareGrant)
    .innerJoin(schema.attempt, eq(schema.attempt.id, schema.shareGrant.attemptId))
    .leftJoin(schema.result, eq(schema.result.attemptId, schema.shareGrant.attemptId))
    .where(and(eq(schema.shareGrant.advisorId, advisorId), isNull(schema.shareGrant.revokedAt)))
    .orderBy(desc(schema.shareGrant.createdAt));
}

/**
 * One active grant to this advisor, with its attempt in the same shape as a participant,
 * or null. Revoked grants and other advisors' grants are never returned.
 */
export async function getSharedAttempt(grantId: string, advisorId: string) {
  const [row] = await getDb()
    .select({
      scope: schema.shareGrant.scope,
      advisorId: schema.shareGrant.advisorId,
      sharedAt: schema.shareGrant.createdAt,
      attempt: {
        id: schema.attempt.id,
        email: schema.attempt.email,
        status: schema.attempt.status,
        locale: schema.attempt.locale,
        seed: schema.attempt.seed,
        activeMs: schema.attempt.activeMs,
        instrumentVersionId: schema.attempt.instrumentVersionId,
      },
    })
    .from(schema.shareGrant)
    .innerJoin(schema.attempt, eq(schema.attempt.id, schema.shareGrant.attemptId))
    .where(
      and(
        eq(schema.shareGrant.id, grantId),
        eq(schema.shareGrant.advisorId, advisorId),
        isNull(schema.shareGrant.revokedAt),
      ),
    )
    .limit(1);
  return row ? { ...row, attempt: row.attempt satisfies Participant } : null;
}

/** Staff reads of student data go to the audit log: who, what, which grant. Never content. */
export async function auditRead(actorId: string, action: string, target: string) {
  await getDb().insert(schema.auditLog).values({ actorId, action, target });
}
