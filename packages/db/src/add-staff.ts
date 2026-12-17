/**
 * Creates or updates a staff account. Students never have accounts; staff cannot sign up
 * themselves, so this is the only way in.
 * Usage: DATABASE_URL=... pnpm --filter @quiz/db add-staff someone@medtech.tn advisor "Full Name"
 * The name is what students see when they pick an advisor to share their report with.
 */
import { randomUUID } from "node:crypto";
import { createDb } from "./client";
import { ROLES, type Role, user } from "./schema";

const STAFF_ROLES: readonly Role[] = ROLES.filter((r) => r !== "student");
const [email, role, name] = process.argv.slice(2);

if (!email?.includes("@") || !STAFF_ROLES.includes(role as Role)) {
  console.error(`Usage: add-staff <email> <${STAFF_ROLES.join("|")}> ["Full name"]`);
  process.exit(1);
}

const db = createDb(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL);
const normalized = email.trim().toLowerCase();
await db
  .insert(user)
  .values({
    id: randomUUID(),
    name: name?.trim() || (normalized.split("@")[0] ?? normalized),
    email: normalized,
    role: role as Role,
  })
  .onConflictDoUpdate({
    target: user.email,
    set: { role: role as Role, ...(name?.trim() ? { name: name.trim() } : {}) },
  });

console.log(`Staff account ready (${role}).`);
process.exit(0);
