import { isCronRequest } from "@/lib/cron";
import { canSendEmail } from "@/lib/email";
import { emailReport, unsentReports } from "@/lib/report-email";

export const maxDuration = 300;

/**
 * Daily safety net: re-sends report emails that failed (provider down, daily quota reached,
 * a crash between scoring and sending). Each attempt is tried at most a few times in total.
 */
export async function GET(request: Request) {
  if (!isCronRequest(request)) return new Response("Unauthorized", { status: 401 });
  if (!canSendEmail()) return Response.json({ skipped: "email not configured" });
  let sent = 0;
  let failed = 0;
  for (const row of await unsentReports()) {
    try {
      if (await emailReport(row)) sent++;
    } catch {
      failed++;
    }
  }
  return Response.json({ sent, failed }, { headers: { "Cache-Control": "no-store" } });
}
