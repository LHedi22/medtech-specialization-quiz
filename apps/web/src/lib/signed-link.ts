import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

export const LINK_TTL_MS = 60 * 60 * 1000;
export const EXPORT_OVERVIEW_PATH = "/api/export/overview";

function mac(payload: string): string {
  if (!env.BETTER_AUTH_SECRET) throw new Error("BETTER_AUTH_SECRET is not configured");
  return createHmac("sha256", `export:${env.BETTER_AUTH_SECRET}`).update(payload).digest("hex");
}

/** A link to `path` that works for one hour, for whoever holds it. */
export function signLink(path: string, params: Record<string, string>, now = Date.now()): string {
  const q = new URLSearchParams({ ...params, exp: String(now + LINK_TTL_MS) });
  q.sort();
  return `${path}?${q.toString()}&sig=${mac(`${path}?${q.toString()}`)}`;
}

/** True when the query was signed for this path and has not expired. */
export function verifyLink(path: string, search: URLSearchParams, now = Date.now()): boolean {
  const sig = search.get("sig") ?? "";
  const q = new URLSearchParams(search);
  q.delete("sig");
  q.sort();
  const exp = Number(q.get("exp"));
  if (!Number.isFinite(exp) || exp < now || exp > now + LINK_TTL_MS) return false;
  const expected = Buffer.from(mac(`${path}?${q.toString()}`), "hex");
  const given = Buffer.from(sig, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
