import { isCronRequest } from "@/lib/cron";
import { applyRetention } from "@/lib/retention";

/** Daily: applies the retention rules. Responds with counts only. */
export async function GET(request: Request) {
  if (!isCronRequest(request)) return new Response("Unauthorized", { status: 401 });
  const counts = await applyRetention();
  return Response.json(counts, { headers: { "Cache-Control": "no-store" } });
}
