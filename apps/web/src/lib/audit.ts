import "server-only";
import { schema } from "@quiz/db";
import { desc, eq, lt } from "drizzle-orm";
import { getDb } from "@/lib/db";

export const AUDIT_PAGE = 50;

/** Newest audit entries first, before an optional timestamp cursor. */
export async function listAudit(before?: Date) {
  return getDb()
    .select({
      id: schema.auditLog.id,
      at: schema.auditLog.at,
      action: schema.auditLog.action,
      target: schema.auditLog.target,
      actorName: schema.user.name,
      actorEmail: schema.user.email,
    })
    .from(schema.auditLog)
    .leftJoin(schema.user, eq(schema.user.id, schema.auditLog.actorId))
    .where(before ? lt(schema.auditLog.at, before) : undefined)
    .orderBy(desc(schema.auditLog.at))
    .limit(AUDIT_PAGE + 1);
}

/** Staff views of protected pages go to the audit log too. */
export async function audit(actorId: string, action: string, target?: string) {
  await getDb()
    .insert(schema.auditLog)
    .values({ actorId, action, target: target ?? null });
}
