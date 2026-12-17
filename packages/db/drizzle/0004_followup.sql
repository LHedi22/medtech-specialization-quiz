CREATE TYPE "public"."followup_choice" AS ENUM('SE', 'CSE', 'RE', 'other', 'undecided');--> statement-breakpoint
CREATE TABLE "followup" (
	"attempt_id" uuid PRIMARY KEY NOT NULL,
	"token_hash" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	"choice" "followup_choice",
	"answered_at" timestamp with time zone,
	CONSTRAINT "followup_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "followup" ADD CONSTRAINT "followup_attempt_id_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempt"("id") ON DELETE cascade ON UPDATE no action;