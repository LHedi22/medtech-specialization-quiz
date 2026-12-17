import "server-only";
import { z } from "zod";

/** Server environment, validated once. Optional providers switch features on when present. */
const schema = z.object({
  DATABASE_URL: z.string().url().optional(),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: z.string().url().optional(),
  // Staff sign-in only (students never sign in). MedTech is Microsoft 365 on medtech.tn.
  // Set "*" locally to allow any email.
  ALLOWED_EMAIL_DOMAIN: z.string().min(1).default("medtech.tn"),
  AUTH_MICROSOFT_CLIENT_ID: z.string().optional(),
  AUTH_MICROSOFT_CLIENT_SECRET: z.string().optional(),
  AUTH_MICROSOFT_TENANT_ID: z.string().optional(),
  AUTH_GOOGLE_CLIENT_ID: z.string().optional(),
  AUTH_GOOGLE_CLIENT_SECRET: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  // Any SMTP mailbox works without a domain, e.g. a Gmail account with an app password:
  // smtps://name%40gmail.com:app-password@smtp.gmail.com:465 (Resend is used when its key is set).
  SMTP_URL: z.string().url().optional(),
  // Rate limits. The Vercel Marketplace Upstash integration sets the KV_* names.
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  KV_REST_API_URL: z.string().url().optional(),
  KV_REST_API_TOKEN: z.string().optional(),
  // Vercel Cron sends "Authorization: Bearer <CRON_SECRET>"; jobs refuse anything else.
  CRON_SECRET: z.string().min(16).optional(),
  // Public address used in emailed links, e.g. https://quiz.medtech.tn
  APP_URL: z.string().url().optional(),
});

export const env = schema.parse(process.env);

/** Domains allowed for staff sign-in, or undefined when every domain is allowed ("*", local dev only). */
export const allowedDomains =
  env.ALLOWED_EMAIL_DOMAIN === "*" ? undefined : env.ALLOWED_EMAIL_DOMAIN;

/** Public URLs of this deployment. Vercel previews get one per commit and one per branch. */
export const deploymentOrigins = [
  env.BETTER_AUTH_URL,
  process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
  process.env.VERCEL_BRANCH_URL && `https://${process.env.VERCEL_BRANCH_URL}`,
  process.env.VERCEL_PROJECT_PRODUCTION_URL &&
    `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
].filter((o): o is string => Boolean(o));

export const providers = {
  microsoft: Boolean(env.AUTH_MICROSOFT_CLIENT_ID && env.AUTH_MICROSOFT_CLIENT_SECRET),
  google: Boolean(env.AUTH_GOOGLE_CLIENT_ID && env.AUTH_GOOGLE_CLIENT_SECRET),
};
