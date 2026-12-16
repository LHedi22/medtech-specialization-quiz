import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Neon's HTTP driver in production and previews (no connection setup on cold starts);
 * a regular TCP driver for local Postgres in Docker and for the Docker fallback host.
 */
export function createDb(url = process.env.DATABASE_URL) {
  if (!url)
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and run `pnpm db:up`.");
  if (new URL(url).hostname.endsWith(".neon.tech")) {
    return drizzleNeon({ client: neon(url), schema, casing: "snake_case" });
  }
  return drizzlePg({ client: postgres(url, { max: 5 }), schema, casing: "snake_case" });
}

export type Db = ReturnType<typeof createDb>;
