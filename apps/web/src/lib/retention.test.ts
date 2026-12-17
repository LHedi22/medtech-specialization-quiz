import { schema } from "@quiz/db";
import { inArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// Needs a real database (local Postgres or the CI db job); skipped otherwise.
describe("retention and follow-up (database)", async () => {
  if (!process.env.DATABASE_URL) {
    it.skip("needs DATABASE_URL", () => {});
    return;
  }
  const { getDb } = await import("./db");
  const { applyRetention, dueFollowups } = await import("./retention");
  const db = getDb();
  const DAY = 86_400_000;
  const now = new Date();
  const ago = (days: number) => new Date(now.getTime() - days * DAY);
  const run = randomUUID().slice(0, 8);
  const ids: string[] = [];

  await db
    .insert(schema.instrumentVersion)
    .values({ id: "0.1.0-draft", checksum: "x" })
    .onConflictDoNothing();

  async function attempt(
    name: string,
    opts: {
      status: "in_progress" | "scored";
      started: Date;
      submitted?: Date;
      research?: boolean;
      contact?: boolean;
    },
  ) {
    const [a] = await db
      .insert(schema.attempt)
      .values({
        email: `${name}-${run}@example.com`,
        tokenHash: `${name}-${run}-${randomUUID()}`,
        instrumentVersionId: "0.1.0-draft",
        locale: "en",
        seed: 1,
        status: opts.status,
        startedAt: opts.started,
        submittedAt: opts.submitted,
      })
      .returning();
    ids.push(a!.id);
    const consents = [{ kind: "test" as const, granted: true }];
    if (opts.research !== undefined)
      consents.push({ kind: "research" as never, granted: opts.research });
    if (opts.contact !== undefined)
      consents.push({ kind: "contact" as never, granted: opts.contact });
    await db
      .insert(schema.consent)
      .values(consents.map((c) => ({ ...c, attemptId: a!.id, textVersion: "test" })));
    return a!.id;
  }

  const rows = async () => db.select().from(schema.attempt).where(inArray(schema.attempt.id, ids));

  afterAll(async () => {
    if (ids.length) await db.delete(schema.attempt).where(inArray(schema.attempt.id, ids));
  });

  it("deletes, de-identifies and keeps attempts by age and consent", async () => {
    const abandonedOld = await attempt("abandoned-old", {
      status: "in_progress",
      started: ago(40),
    });
    const abandonedNew = await attempt("abandoned-new", { status: "in_progress", started: ago(5) });
    const expired = await attempt("expired", {
      status: "scored",
      started: ago(800),
      submitted: ago(800),
      research: false,
    });
    const research = await attempt("research", {
      status: "scored",
      started: ago(800),
      submitted: ago(800),
      research: true,
    });
    const recent = await attempt("recent", {
      status: "scored",
      started: ago(100),
      submitted: ago(100),
    });

    await applyRetention(now);
    const byId = new Map((await rows()).map((r) => [r.id, r]));
    expect(byId.has(abandonedOld)).toBe(false);
    expect(byId.has(abandonedNew)).toBe(true);
    expect(byId.has(expired)).toBe(false);
    expect(byId.get(research)).toMatchObject({ email: null, tokenHash: null });
    expect(byId.get(recent)?.email).toContain("recent-");
  });

  it("deletes imported choices after 2 years", async () => {
    const oldEmail = `choice-old-${run}@example.com`;
    const newEmail = `choice-new-${run}@example.com`;
    await db.insert(schema.programChoice).values([
      { email: oldEmail, program: "SE", importedAt: ago(800) },
      { email: newEmail, program: "RE", importedAt: ago(10) },
    ]);
    await applyRetention(now);
    const left = await db
      .select({ email: schema.programChoice.email })
      .from(schema.programChoice)
      .where(inArray(schema.programChoice.email, [oldEmail, newEmail]));
    expect(left.map((r) => r.email)).toEqual([newEmail]);
    await db.delete(schema.programChoice).where(inArray(schema.programChoice.email, [newEmail]));
  });

  it("picks only contact-consenting attempts submitted about a year ago", async () => {
    const due = await attempt("due", {
      status: "scored",
      started: ago(370),
      submitted: ago(370),
      contact: true,
    });
    const noConsent = await attempt("noconsent", {
      status: "scored",
      started: ago(370),
      submitted: ago(370),
      contact: false,
    });
    const tooEarly = await attempt("early", {
      status: "scored",
      started: ago(200),
      submitted: ago(200),
      contact: true,
    });
    const picked = new Set((await dueFollowups(now, 10_000)).map((r) => r.id));
    expect(picked.has(due)).toBe(true);
    expect(picked.has(noConsent)).toBe(false);
    expect(picked.has(tooEarly)).toBe(false);
  });
});
