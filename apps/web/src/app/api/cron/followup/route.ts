import { schema } from "@quiz/db";
import { isCronRequest } from "@/lib/cron";
import { getDb } from "@/lib/db";
import { canSendEmail, sendFollowup } from "@/lib/email";
import { env } from "@/lib/env";
import { newToken } from "@/lib/participant";
import { dueFollowups } from "@/lib/retention";

/**
 * Daily: sends the one-year follow-up to students who gave contact consent.
 * The follow-up row is written before the email, so a crash can never send twice.
 */
export async function GET(request: Request) {
  if (!isCronRequest(request)) return new Response("Unauthorized", { status: 401 });
  const base = env.APP_URL ?? env.BETTER_AUTH_URL;
  if (!canSendEmail() || !base) {
    return Response.json({ skipped: "email or APP_URL not configured" });
  }
  let sent = 0;
  let failed = 0;
  for (const row of await dueFollowups()) {
    const { token, tokenHash } = newToken();
    const [created] = await getDb()
      .insert(schema.followup)
      .values({ attemptId: row.id, tokenHash })
      .onConflictDoNothing()
      .returning();
    if (!created) continue;
    try {
      const locale = row.locale === "fr" ? "fr" : "en";
      await sendFollowup(row.email, `${base}/${locale}/followup/${token}`);
      sent++;
    } catch {
      failed++; // the row stays: one attempt per student, never a second email
    }
  }
  return Response.json({ sent, failed }, { headers: { "Cache-Control": "no-store" } });
}
