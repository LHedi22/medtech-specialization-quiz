import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { schema } from "@quiz/db";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Actor } from "./authz";
import { getDb } from "./db";

/**
 * Students take the test without an account. Starting creates an attempt and gives the browser
 * a random token in an httpOnly cookie; the database keeps only the token's SHA-256. Whoever
 * holds the cookie can continue that attempt, and nobody else can.
 */
export const PARTICIPANT_COOKIE = "quiz_attempt";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days to finish and come back to the report

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function newToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

export async function setParticipantCookie(attemptId: string, token: string) {
  (await cookies()).set(PARTICIPANT_COOKIE, `${attemptId}.${token}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** The attempt this browser owns, or null. Reads cookies, so call it inside Suspense. */
export async function getParticipant() {
  const raw = (await cookies()).get(PARTICIPANT_COOKIE)?.value;
  const [attemptId, token] = raw?.split(".") ?? [];
  if (!attemptId || !token || !UUID.test(attemptId)) return null;
  await connection(); // request-time only: the client below must not start during prerendering
  const [row] = await getDb()
    .select({
      id: schema.attempt.id,
      email: schema.attempt.email,
      status: schema.attempt.status,
      locale: schema.attempt.locale,
      seed: schema.attempt.seed,
      activeMs: schema.attempt.activeMs,
      instrumentVersionId: schema.attempt.instrumentVersionId,
    })
    .from(schema.attempt)
    .where(and(eq(schema.attempt.id, attemptId), eq(schema.attempt.tokenHash, hashToken(token))))
    .limit(1);
  return row ?? null;
}

export function participantActor(p: { id: string } | null): Actor | null {
  return p ? { id: p.id, role: "participant" } : null;
}

export type Participant = NonNullable<Awaited<ReturnType<typeof getParticipant>>>;

/** Saved answers of an attempt, keyed by item id. */
export async function getAnswers(attemptId: string): Promise<Record<string, unknown>> {
  const rows = await getDb()
    .select({ itemId: schema.answer.itemId, value: schema.answer.value })
    .from(schema.answer)
    .where(eq(schema.answer.attemptId, attemptId));
  return Object.fromEntries(rows.map((r) => [r.itemId, r.value]));
}
