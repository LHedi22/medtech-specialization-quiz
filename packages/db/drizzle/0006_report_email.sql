ALTER TABLE "attempt" ADD COLUMN "report_emailed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "attempt" ADD COLUMN "report_email_claimed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "attempt" ADD COLUMN "report_email_tries" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Reports submitted before this migration were already emailed (or attempted): never resend them.
UPDATE "attempt" SET "report_emailed_at" = "submitted_at" WHERE "submitted_at" IS NOT NULL;
