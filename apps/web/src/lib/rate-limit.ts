import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { env } from "./env";

/**
 * Fixed-window rate limits. Uses Upstash Redis (REST) when configured, so limits hold across
 * all serverless instances; otherwise an in-memory counter per instance (local dev and CI).
 * Keys are hashed, so raw IPs and emails never reach Redis.
 */
export type Rule = { name: string; limit: number; windowSec: number };

export const RULES = {
  // Whole classes start together behind one campus IP, so the IP limit is generous.
  // A cohort of ~300 plus retries and second devices fits with room; per-email limits stop abuse.
  startPerIp: { name: "start-ip", limit: 1500, windowSec: 600 },
  startPerEmail: { name: "start-email", limit: 6, windowSec: 3600 },
  save: { name: "save", limit: 120, windowSec: 60 },
  submit: { name: "submit", limit: 10, windowSec: 60 },
  pdf: { name: "pdf", limit: 10, windowSec: 60 },
  reportAction: { name: "report-action", limit: 30, windowSec: 60 },
} as const satisfies Record<string, Rule>;

const url = env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL;
const token = env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN;

const memory = new Map<string, { count: number; resetAt: number }>();

function keyFor(rule: Rule, subject: string, now: number) {
  const window = Math.floor(now / 1000 / rule.windowSec);
  const hashed = createHash("sha256").update(subject).digest("base64url").slice(0, 22);
  return `rl:${rule.name}:${window}:${hashed}`;
}

async function incrRedis(key: string, windowSec: number): Promise<number> {
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify([
      ["INCR", key],
      ["EXPIRE", key, String(windowSec + 5)],
    ]),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`rate limit store responded ${res.status}`);
  const [incr] = (await res.json()) as [{ result: number }];
  return incr.result;
}

function incrMemory(key: string, windowSec: number, now: number): number {
  const entry = memory.get(key);
  if (entry && entry.resetAt > now) return ++entry.count;
  if (memory.size > 10_000) {
    for (const [k, v] of memory) if (v.resetAt <= now) memory.delete(k);
  }
  memory.set(key, { count: 1, resetAt: now + windowSec * 1000 });
  return 1;
}

/** True when the request may go ahead. Fails open if the store is down: limits are a guard, not auth. */
export async function allow(rule: Rule, subject: string, now = Date.now()): Promise<boolean> {
  const key = keyFor(rule, subject, now);
  try {
    const count =
      url && token ? await incrRedis(key, rule.windowSec) : incrMemory(key, rule.windowSec, now);
    return count <= rule.limit;
  } catch {
    return true;
  }
}

/** The caller's IP as Vercel reports it, for per-network limits only. Never stored raw. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}
