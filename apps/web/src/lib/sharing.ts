import { schema } from "@quiz/db";
import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";

/** Advisors a student can pick from: staff accounts with the advisor role. Names only. */
export async function listAdvisors() {
  return getDb()
    .select({ id: schema.user.id, name: schema.user.name })
    .from(schema.user)
    .where(eq(schema.user.role, "advisor"))
    .orderBy(asc(schema.user.name));
}

/** The attempt's active grants, with the advisor's name. */
export async function listGrants(attemptId: string) {
  return getDb()
    .select({
      id: schema.shareGrant.id,
      scope: schema.shareGrant.scope,
      advisorName: schema.user.name,
    })
    .from(schema.shareGrant)
    .innerJoin(schema.user, eq(schema.user.id, schema.shareGrant.advisorId))
    .where(and(eq(schema.shareGrant.attemptId, attemptId), isNull(schema.shareGrant.revokedAt)))
    .orderBy(asc(schema.shareGrant.createdAt));
}

export async function getFeedback(attemptId: string) {
  const [row] = await getDb()
    .select({ helpful: schema.reportFeedback.helpful })
    .from(schema.reportFeedback)
    .where(eq(schema.reportFeedback.attemptId, attemptId))
    .limit(1);
  return row?.helpful ?? null;
}

const Locale = z.enum(["en", "fr"]).catch("en");
export const ShareInput = z.object({
  locale: Locale,
  advisorId: z.string().min(1).max(64),
  scope: z.enum(["scores", "full"]),
});
export const RevokeInput = z.object({ locale: Locale, grantId: z.uuid() });
export const FeedbackInput = z.object({
  locale: Locale,
  helpful: z.coerce.number().int().min(1).max(5),
});
