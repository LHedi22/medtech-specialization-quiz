CREATE TYPE "public"."program" AS ENUM('SE', 'CSE', 'RE');--> statement-breakpoint
CREATE TABLE "program_choice" (
	"email" text PRIMARY KEY NOT NULL,
	"program" "program" NOT NULL,
	"imported_by" text,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "program_choice" ADD CONSTRAINT "program_choice_imported_by_user_id_fk" FOREIGN KEY ("imported_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;