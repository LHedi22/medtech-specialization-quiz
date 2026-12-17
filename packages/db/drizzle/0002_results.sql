CREATE TABLE "result" (
	"attempt_id" uuid PRIMARY KEY NOT NULL,
	"model_version" text NOT NULL,
	"shares" jsonb NOT NULL,
	"snapshot" jsonb NOT NULL,
	"flags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "result" ADD CONSTRAINT "result_attempt_id_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempt"("id") ON DELETE cascade ON UPDATE no action;