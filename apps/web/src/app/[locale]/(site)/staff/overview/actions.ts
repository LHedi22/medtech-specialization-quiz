"use server";

import { z } from "zod";
import { audit } from "@/lib/audit";
import { authorize } from "@/lib/authz";
import { getSession, toActor } from "@/lib/session";
import { EXPORT_OVERVIEW_PATH, signLink } from "@/lib/signed-link";

export type ExportState = { url?: string; error?: "forbidden" };

/** Signs a one-hour download link for the overview CSV, after checking the role. */
export async function createOverviewExport(
  _prev: ExportState,
  form: FormData,
): Promise<ExportState> {
  const actor = toActor(await getSession());
  if (!actor || !authorize(actor, "stats:read")) return { error: "forbidden" };
  const locale = z.enum(["en", "fr"]).catch("en").parse(form.get("locale"));
  await audit(actor.id, "stats.export");
  return { url: signLink(EXPORT_OVERVIEW_PATH, { locale }) };
}
