import "server-only";
import { schema } from "@quiz/db";
import { and, eq, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { getDb } from "./db";
import { canSendEmail, sendReport } from "./email";
import { env } from "./env";
import type { Participant } from "./participant";
import { buildReportPdf } from "./report-pdf";
import { renderAttemptReport } from "./report-view";

/** After this many failed sends we stop trying; the student still has the report and the PDF. */
export const MAX_EMAIL_TRIES = 5;
/** A claim older than this is treated as a crashed send and may be retried. */
const CLAIM_TTL = sql`interval '10 minutes'`;
/** PDF rendering is CPU-bound: at most this many reports render and send at once per instance. */
const CONCURRENCY = 2;

let running = 0;
const waiting: (() => void)[] = [];
async function limited<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= CONCURRENCY) await new Promise<void>((resolve) => waiting.push(resolve));
  running++;
  try {
    return await fn();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

/**
 * Emails a finished attempt its report as a PDF, to the address the student typed for it.
 * Safe to call more than once: a claim in the database makes sure only one caller sends, and
 * the attempt is stamped when the provider accepts the email. A failure releases the claim so
 * the next report visit or the daily cron retries it.
 * The caller has already authorized the participant. Never logs the address or the report.
 */
export async function emailReport(participant: Participant & { email: string | null }) {
  if (!participant.email || !canSendEmail()) return false;
  const db = getDb();
  const a = schema.attempt;
  const [claimed] = await db
    .update(a)
    .set({ reportEmailClaimedAt: sql`now()`, reportEmailTries: sql`${a.reportEmailTries} + 1` })
    .where(
      and(
        eq(a.id, participant.id),
        isNotNull(a.submittedAt),
        isNull(a.reportEmailedAt),
        lt(a.reportEmailTries, MAX_EMAIL_TRIES),
        or(isNull(a.reportEmailClaimedAt), lt(a.reportEmailClaimedAt, sql`now() - ${CLAIM_TTL}`)),
      ),
    )
    .returning();
  if (!claimed) return false;

  try {
    const sent = await limited(() => buildAndSend(participant, participant.email!));
    await db
      .update(a)
      .set(sent ? { reportEmailedAt: sql`now()` } : { reportEmailClaimedAt: null })
      .where(eq(a.id, participant.id));
    return sent;
  } catch (error) {
    await db.update(a).set({ reportEmailClaimedAt: null }).where(eq(a.id, participant.id));
    throw error;
  }
}

async function buildAndSend(participant: Participant, email: string) {
  const locale = participant.locale === "fr" ? "fr" : "en";
  const view = await renderAttemptReport(participant, locale);
  if (!view) return false;
  const { pdf, filename } = await buildReportPdf(view, locale);
  const t = await getTranslations({ locale, namespace: "reportEmail" });
  const link = env.APP_URL ? `${env.APP_URL.replace(/\/$/, "")}/${locale}` : undefined;
  await sendReport(email, {
    subject: t("subject"),
    text: [t("hello"), "", t("body"), "", t("advice"), link ? `\n${link}` : "", "", t("noReply")]
      .join("\n")
      .replace(/\n{3,}/g, "\n\n"),
    attachment: { filename, content: Buffer.from(pdf) },
  });
  return true;
}

/** Finished attempts from the last week whose report email has not gone out yet. */
export async function unsentReports(limit = 100) {
  const a = schema.attempt;
  return getDb()
    .select({
      id: a.id,
      email: a.email,
      status: a.status,
      locale: a.locale,
      seed: a.seed,
      activeMs: a.activeMs,
      instrumentVersionId: a.instrumentVersionId,
    })
    .from(a)
    .where(
      and(
        isNotNull(a.submittedAt),
        isNotNull(a.email),
        isNull(a.reportEmailedAt),
        lt(a.reportEmailTries, MAX_EMAIL_TRIES),
        sql`${a.submittedAt} > now() - interval '7 days'`,
      ),
    )
    .limit(limit);
}
