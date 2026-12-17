import "server-only";
import { createDb, schema } from "@quiz/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins/email-otp";
import { isAllowedEmail } from "./email-domain";
import { sendSignInCode } from "./email";
import { allowedDomains, deploymentOrigins, env, providers } from "./env";

function createAuth() {
  const db = createDb(env.DATABASE_URL);
  const domainError = () =>
    new APIError("FORBIDDEN", {
      message: "email_domain_not_allowed",
      code: "EMAIL_DOMAIN_NOT_ALLOWED",
    });

  return betterAuth({
    appName: "MedTech specialization quiz",
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL ?? deploymentOrigins[0],
    trustedOrigins: deploymentOrigins,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    session: {
      // Staff open students' reports, often on shared office computers: a working day, renewed
      // while in use, instead of a session that never ends.
      expiresIn: 60 * 60 * 12,
      updateAge: 60 * 60,
    },
    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "student", input: false },
        locale: { type: "string", required: false, defaultValue: "en", input: false },
      },
    },
    socialProviders: {
      ...(providers.microsoft && {
        microsoft: {
          clientId: env.AUTH_MICROSOFT_CLIENT_ID!,
          clientSecret: env.AUTH_MICROSOFT_CLIENT_SECRET!,
          tenantId: env.AUTH_MICROSOFT_TENANT_ID ?? "organizations",
          disableSignUp: true,
        },
      }),
      ...(providers.google && {
        google: {
          clientId: env.AUTH_GOOGLE_CLIENT_ID!,
          clientSecret: env.AUTH_GOOGLE_CLIENT_SECRET!,
          disableSignUp: true,
        },
      }),
    },
    databaseHooks: {
      user: {
        create: {
          // Sign-up is off: staff accounts are created with `pnpm --filter @quiz/db add-staff`.
          // This guard stays as a second line in case a plugin ever creates users.
          before: async (user) => {
            if (!isAllowedEmail(user.email, allowedDomains)) throw domainError();
            return { data: { ...user, role: "student" } };
          },
        },
      },
    },
    rateLimit: { enabled: true, window: 60, max: 30 },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        allowedAttempts: 5,
        // Several staff sign in from the same campus address at once (default: 3 a minute).
        rateLimit: { window: 60, max: 10 },
        disableSignUp: true, // students never sign in; staff are added by an admin
        async sendVerificationOTP({ email, otp }) {
          if (!isAllowedEmail(email, allowedDomains)) throw domainError();
          await sendSignInCode(email, otp);
        },
      }),
      nextCookies(), // must stay last
    ],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

/** Lazily created so builds and static pages never need a database connection. */
export function getAuth() {
  instance ??= createAuth();
  return instance;
}

export type Session = NonNullable<
  Awaited<ReturnType<ReturnType<typeof createAuth>["api"]["getSession"]>>
>;
