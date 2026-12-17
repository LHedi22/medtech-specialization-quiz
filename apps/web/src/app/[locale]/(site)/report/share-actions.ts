"use server";

import { schema } from "@quiz/db";
import { and, eq, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "@/i18n/navigation";
import { authorize } from "@/lib/authz";
import { getDb } from "@/lib/db";
import { getParticipant, participantActor } from "@/lib/participant";
import { allow, RULES } from "@/lib/rate-limit";
import { FeedbackInput, RevokeInput, ShareInput } from "@/lib/sharing";

/** The finished attempt this browser owns, if it may do `action`. */
async function finishedAttempt(action: "result:share" | "feedback:give") {
  const participant = await getParticipant();
  if (!participant || participant.status === "in_progress") return null;
  if (!(await allow(RULES.reportAction, participant.id))) return null;
  return authorize(participantActor(participant), action) ? participant : null;
}

/** Lets one advisor see this report. Re-sharing with the same advisor replaces the scope. */
export async function shareReport(form: FormData): Promise<void> {
  const input = ShareInput.safeParse(Object.fromEntries(form));
  const locale = input.success ? input.data.locale : "en";
  const participant = await finishedAttempt("result:share");
  if (!input.success || !participant) return redirect({ href: "/report", locale });

  const db = getDb();
  const [advisor] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(and(eq(schema.user.id, input.data.advisorId), eq(schema.user.role, "advisor")))
    .limit(1);
  if (advisor) {
    await db.transaction(async (tx) => {
      await tx
        .update(schema.shareGrant)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(schema.shareGrant.attemptId, participant.id),
            eq(schema.shareGrant.advisorId, advisor.id),
            isNull(schema.shareGrant.revokedAt),
          ),
        );
      await tx
        .insert(schema.shareGrant)
        .values({ attemptId: participant.id, advisorId: advisor.id, scope: input.data.scope });
      await tx.insert(schema.auditLog).values({
        action: `share.grant.${input.data.scope}`,
        target: `attempt:${participant.id} advisor:${advisor.id}`,
      });
    });
  }
  refresh(); // re-render the report in place, keeping the scroll position
}

/** Stops sharing. The grant row stays, marked revoked. */
export async function revokeShare(form: FormData): Promise<void> {
  const input = RevokeInput.safeParse(Object.fromEntries(form));
  const locale = input.success ? input.data.locale : "en";
  const participant = await finishedAttempt("result:share");
  if (!input.success || !participant) return redirect({ href: "/report", locale });

  const db = getDb();
  const revoked = await db
    .update(schema.shareGrant)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(schema.shareGrant.id, input.data.grantId),
        eq(schema.shareGrant.attemptId, participant.id), // only this attempt's own grants
        isNull(schema.shareGrant.revokedAt),
      ),
    )
    .returning();
  if (revoked.length > 0) {
    await db.insert(schema.auditLog).values({
      action: "share.revoke",
      target: `attempt:${participant.id} grant:${input.data.grantId}`,
    });
  }
  refresh(); // re-render the report in place, keeping the scroll position
}

/** Saves the 1 to 5 helpfulness rating; a new tap replaces the old one. */
export async function rateReport(form: FormData): Promise<void> {
  const input = FeedbackInput.safeParse(Object.fromEntries(form));
  const locale = input.success ? input.data.locale : "en";
  const participant = await finishedAttempt("feedback:give");
  if (!input.success || !participant) return redirect({ href: "/report", locale });

  await getDb()
    .insert(schema.reportFeedback)
    .values({ attemptId: participant.id, helpful: input.data.helpful })
    .onConflictDoUpdate({
      target: schema.reportFeedback.attemptId,
      set: { helpful: input.data.helpful, updatedAt: new Date() },
    });
  refresh(); // re-render the report in place, keeping the scroll position
}
