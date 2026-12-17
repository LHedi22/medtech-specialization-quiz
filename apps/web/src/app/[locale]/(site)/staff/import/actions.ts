"use server";

import { schema } from "@quiz/db";
import { sql } from "drizzle-orm";
import { audit } from "@/lib/audit";
import { authorize } from "@/lib/authz";
import { MAX_BYTES, parseChoices, type RowError } from "@/lib/choices-csv";
import { getDb } from "@/lib/db";
import { allow, RULES } from "@/lib/rate-limit";
import { getSession, toActor } from "@/lib/session";

export type ImportState =
  | { status: "idle" }
  | { status: "error"; reason: "forbidden" | "file" | "empty" | "header" | "tooMany" | "busy" }
  | { status: "done"; imported: number; errors: RowError[]; moreErrors: number };

const SHOWN_ERRORS = 20;

/** Imports the registrar's CSV of final choices. Emails are stored, never logged. */
export async function importChoices(_prev: ImportState, form: FormData): Promise<ImportState> {
  const session = await getSession();
  const actor = toActor(session);
  if (!actor || !authorize(actor, "choices:import"))
    return { status: "error", reason: "forbidden" };
  if (!(await allow(RULES.reportAction, actor.id))) return { status: "error", reason: "busy" };

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES) {
    return { status: "error", reason: "file" };
  }
  const parsed = parseChoices(await file.text());
  if (!parsed.ok) return { status: "error", reason: parsed.reason };

  const db = getDb();
  await db.transaction(async (tx) => {
    for (let i = 0; i < parsed.rows.length; i += 500) {
      await tx
        .insert(schema.programChoice)
        .values(parsed.rows.slice(i, i + 500).map((r) => ({ ...r, importedBy: actor.id })))
        .onConflictDoUpdate({
          target: schema.programChoice.email,
          set: {
            program: sql`excluded.program`,
            importedBy: sql`excluded.imported_by`,
            importedAt: sql`now()`,
          },
        });
    }
  });
  await audit(actor.id, "choices.import", `rows:${parsed.rows.length}`);
  return {
    status: "done",
    imported: parsed.rows.length,
    errors: parsed.errors.slice(0, SHOWN_ERRORS),
    moreErrors: Math.max(0, parsed.errors.length - SHOWN_ERRORS),
  };
}
