CREATE TYPE "public"."share_scope" AS ENUM('scores', 'full');--> statement-breakpoint
CREATE TABLE "report_feedback" (
	"attempt_id" uuid PRIMARY KEY NOT NULL,
	"helpful" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "report_feedback_helpful_range" CHECK ("report_feedback"."helpful" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "share_grant" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"advisor_id" text NOT NULL,
	"scope" "share_scope" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "report_feedback" ADD CONSTRAINT "report_feedback_attempt_id_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_grant" ADD CONSTRAINT "share_grant_attempt_id_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_grant" ADD CONSTRAINT "share_grant_advisor_id_user_id_fk" FOREIGN KEY ("advisor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "share_grant_advisor_idx" ON "share_grant" USING btree ("advisor_id");--> statement-breakpoint
CREATE INDEX "share_grant_attempt_idx" ON "share_grant" USING btree ("attempt_id");