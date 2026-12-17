/**
 * Shared Sentry settings for the browser, Node and edge runtimes. Errors only, EU region.
 * No personal data leaves the app: no cookies, headers, bodies, query strings, users or
 * console breadcrumbs, and any email address in a message is masked.
 */
import type { ErrorEvent } from "@sentry/nextjs";

// A DSN is public by design (it ships to every browser); the env var can override it.
export const SENTRY_DSN =
  process.env.NEXT_PUBLIC_SENTRY_DSN ??
  "https://74a8378ad0dca5a913791212dc8f7c4f@o4512617259663360.ingest.de.sentry.io/4512617271787600";

export const sentryIngestOrigin = new URL(SENTRY_DSN).origin;

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const mask = (s?: string) => s?.replace(EMAIL, "[email]");

/** Drops the query string and secret path segments (the one-year follow-up link's token). */
export const maskPath = (url?: string) =>
  url?.split("?")[0]?.replace(/\/followup\/[^/]+/, "/followup/[token]");

export function scrub(event: ErrorEvent): ErrorEvent {
  delete event.user;
  delete event.extra;
  if (event.request) {
    event.request = { method: event.request.method, url: maskPath(event.request.url) };
  }
  event.transaction = maskPath(event.transaction);
  event.message = mask(event.message);
  for (const ex of event.exception?.values ?? []) ex.value = mask(ex.value);
  event.breadcrumbs = event.breadcrumbs
    ?.filter((b) => b.category !== "console")
    .map((b) => ({ ...b, message: maskPath(mask(b.message)), data: undefined }));
  return event;
}

export const sentryOptions = {
  dsn: SENTRY_DSN,
  // Only deployed builds report; local runs and tests stay quiet.
  enabled: process.env.NODE_ENV === "production" && Boolean(process.env.NEXT_PUBLIC_VERCEL_ENV),
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
  sendDefaultPii: false,
  tracesSampleRate: 0,
  beforeSend: scrub,
};
