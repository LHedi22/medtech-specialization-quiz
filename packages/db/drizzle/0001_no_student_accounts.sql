ALTER TABLE "attempt" DROP CONSTRAINT "attempt_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "attempt" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "consent" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "attempt" ADD COLUMN "email" text;--> statement-breakpoint
ALTER TABLE "attempt" ADD COLUMN "token_hash" text;--> statement-breakpoint
ALTER TABLE "consent" ADD COLUMN "attempt_id" uuid;--> statement-breakpoint
ALTER TABLE "attempt" ADD CONSTRAINT "attempt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent" ADD CONSTRAINT "consent_attempt_id_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attempt_email_idx" ON "attempt" USING btree ("email","started_at");--> statement-breakpoint
CREATE INDEX "consent_attempt_kind_idx" ON "consent" USING btree ("attempt_id","kind","at");--> statement-breakpoint
ALTER TABLE "attempt" ADD CONSTRAINT "attempt_token_hash_unique" UNIQUE("token_hash");--> statement-breakpoint
ALTER TABLE "consent" ADD CONSTRAINT "consent_owner_chk" CHECK (num_nonnulls("consent"."user_id", "consent"."attempt_id") = 1);