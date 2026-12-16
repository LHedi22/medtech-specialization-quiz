import "server-only";
import { createDb, type Db } from "@quiz/db";
import { env } from "./env";

let instance: Db | undefined;

/** One database client per server instance, created on first use (never at build time). */
export function getDb(): Db {
  instance ??= createDb(env.DATABASE_URL);
  return instance;
}
