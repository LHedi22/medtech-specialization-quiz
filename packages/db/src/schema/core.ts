/**
 * Cohorts, consent, versioned instruments, attempts, answers and the audit log.
 * Content tables (items, sentences, occupations) and results arrive in phases 2 and 4.
 */
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

const createdAt = timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const cohortStatusEnum = pgEnum("cohort_status", ["pilot", "live", "closed"]);

export const cohort = pgTable("cohort", {
  id: uuid("id").primaryKey().defaultRandom(),
  year: integer("year").notNull(),
  label: text("label").notNull().unique(),
  choiceDeadline: date("choice_deadline"),
  status: cohortStatusEnum("status").notNull().default("pilot"),
  createdAt,
});

export const consentKindEnum = pgEnum("consent_kind", ["test", "contact", "research"]);

/**
 * Append-only. The current state for a kind is the latest row for (owner, kind).
 * Students have no account, so their consent belongs to an attempt; staff consent to a user.
 */
export const consent = pgTable(
  "consent",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    attemptId: uuid("attempt_id").references((): AnyPgColumn => attempt.id, {
      onDelete: "cascade",
    }),
    kind: consentKindEnum("kind").notNull(),
    granted: boolean("granted").notNull(),
    textVersion: text("text_version").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("consent_user_kind_idx").on(t.userId, t.kind, t.at),
    index("consent_attempt_kind_idx").on(t.attemptId, t.kind, t.at),
    check("consent_owner_chk", sql`num_nonnulls(${t.userId}, ${t.attemptId}) = 1`),
  ],
);

export const instrumentStatusEnum = pgEnum("instrument_status", [
  "draft",
  "validated",
  "live",
  "retired",
]);

export const instrumentVersion = pgTable("instrument_version", {
  id: text("id").primaryKey(), // e.g. "1.0.0-pilot"
  status: instrumentStatusEnum("status").notNull().default("draft"),
  checksum: text("checksum").notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt,
});

export const attemptStatusEnum = pgEnum("attempt_status", [
  "in_progress",
  "submitted",
  "scored",
  "flagged",
  "abandoned",
]);

/**
 * One sitting of the questionnaire. Students take it without an account: the attempt holds the
 * email the report goes to, and the browser holds a random token whose SHA-256 is `tokenHash`.
 */
export const attempt = pgTable(
  "attempt",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    email: text("email"),
    tokenHash: text("token_hash").unique(),
    cohortId: uuid("cohort_id").references(() => cohort.id, { onDelete: "set null" }),
    instrumentVersionId: text("instrument_version_id")
      .notNull()
      .references(() => instrumentVersion.id),
    locale: text("locale").notNull(),
    seed: integer("seed").notNull(),
    status: attemptStatusEnum("status").notNull().default("in_progress"),
    isFirst: boolean("is_first").notNull().default(true),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    activeMs: integer("active_ms").notNull().default(0),
    // Report email delivery: claimed before sending (so two senders never both send), stamped
    // once the provider accepts it, retried by the daily cron while unstamped.
    reportEmailedAt: timestamp("report_emailed_at", { withTimezone: true }),
    reportEmailClaimedAt: timestamp("report_email_claimed_at", { withTimezone: true }),
    reportEmailTries: integer("report_email_tries").notNull().default(0),
  },
  (t) => [
    index("attempt_user_idx").on(t.userId, t.startedAt),
    index("attempt_email_idx").on(t.email, t.startedAt),
  ],
);

export const answer = pgTable(
  "answer",
  {
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempt.id, { onDelete: "cascade" }),
    itemId: text("item_id").notNull(),
    value: jsonb("value").notNull(),
    responseMs: integer("response_ms"),
    revision: integer("revision").notNull().default(0),
    answeredAt: timestamp("answered_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.attemptId, t.itemId] })],
);

/** Append-only log of staff reads of personal data and sensitive actions. No content. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    target: text("target"),
    ipHash: text("ip_hash"),
    at: timestamp("at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [index("audit_log_at_idx").on(t.at)],
);

/**
 * The scored result of a submitted attempt: written once at submit, never updated.
 * `snapshot` is the report data (keys and numbers, no text), validated by @quiz/report.
 */
export const result = pgTable("result", {
  attemptId: uuid("attempt_id")
    .primaryKey()
    .references(() => attempt.id, { onDelete: "cascade" }),
  modelVersion: text("model_version").notNull(),
  shares: jsonb("shares").notNull(),
  snapshot: jsonb("snapshot").notNull(),
  flags: jsonb("flags").notNull().default([]),
  createdAt,
});

export const shareScopeEnum = pgEnum("share_scope", ["scores", "full"]);

/**
 * A student lets one advisor see their report. "scores" hides the personality section.
 * Revoking sets revokedAt; the row stays so the audit trail is complete.
 */
export const shareGrant = pgTable(
  "share_grant",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempt.id, { onDelete: "cascade" }),
    advisorId: text("advisor_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    scope: shareScopeEnum("scope").notNull(),
    createdAt,
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [
    index("share_grant_advisor_idx").on(t.advisorId),
    index("share_grant_attempt_idx").on(t.attemptId),
  ],
);

/** "Was this report helpful?" on a 1 to 5 scale, one answer per attempt (the latest wins). */
export const reportFeedback = pgTable(
  "report_feedback",
  {
    attemptId: uuid("attempt_id")
      .primaryKey()
      .references(() => attempt.id, { onDelete: "cascade" }),
    helpful: integer("helpful").notNull(),
    createdAt,
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [check("report_feedback_helpful_range", sql`${t.helpful} between 1 and 5`)],
);

export const followupChoiceEnum = pgEnum("followup_choice", [
  "SE",
  "CSE",
  "RE",
  "other",
  "undecided",
]);

/**
 * The one-year follow-up email, only for attempts with contact consent. The link carries a
 * random token whose SHA-256 is `tokenHash`; the answer is the program the student chose.
 */
export const followup = pgTable("followup", {
  attemptId: uuid("attempt_id")
    .primaryKey()
    .references(() => attempt.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  choice: followupChoiceEnum("choice"),
  answeredAt: timestamp("answered_at", { withTimezone: true }),
});

export const programEnum = pgEnum("program", ["SE", "CSE", "RE"]);

/**
 * The program each student actually chose, imported by the registrar as CSV. Matched to
 * attempts by email for the dean's recommended-vs-chosen view. Deleted with the 2-year
 * retention rule.
 */
export const programChoice = pgTable("program_choice", {
  email: text("email").primaryKey(), // lowercased
  program: programEnum("program").notNull(),
  importedBy: text("imported_by").references(() => user.id, { onDelete: "set null" }),
  importedAt: timestamp("imported_at", { withTimezone: true }).notNull().defaultNow(),
});
