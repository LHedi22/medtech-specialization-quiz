/**
 * Seeds a local or preview database with synthetic data only. Never run against production.
 * Usage: pnpm --filter @quiz/db seed
 */
import { createDb } from "./client";
import { cohort, instrumentVersion } from "./schema";

const url = process.env.DATABASE_URL ?? "";
if (process.env.VERCEL_ENV === "production") {
  throw new Error("Refusing to seed production.");
}

const db = createDb(url);

await db
  .insert(cohort)
  .values({ year: 2027, label: "Pre-engineering 2026-2027 (pilot)", status: "pilot" })
  .onConflictDoNothing();

await db
  .insert(instrumentVersion)
  .values({ id: "0.1.0-dev", status: "draft", checksum: "dev" })
  .onConflictDoNothing();

console.log("Seeded synthetic cohort and dev instrument version.");
process.exit(0);
