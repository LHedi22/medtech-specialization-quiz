# Setup guide

## Local development

```bash
corepack enable
pnpm install
cp .env.example apps/web/.env.local     # then fill BETTER_AUTH_SECRET (openssl rand -base64 32)
pnpm db:up                              # Postgres 17 in Docker on localhost:5432
pnpm db:migrate
pnpm --filter @quiz/db seed             # synthetic cohort + dev instrument version
pnpm dev                                # http://localhost:3000
```

Students never sign in: open http://localhost:3000/en/start, type any email and start.
Staff sign in at `/en/staff/sign-in`, but only once an account exists:
`pnpm --filter @quiz/db add-staff you@medtech.tn admin`. Without `RESEND_API_KEY` the 6-digit
code is printed in the `pnpm dev` terminal.

## Vercel and Neon

The Vercel project and the Neon database exist. What the code already handles:

- `apps/web/vercel.json` pins functions to `fra1` and builds with `pnpm run build:vercel`, which
  applies pending migrations (`packages/db/src/migrate.ts`) before `next build`. Each preview gets
  its own Neon branch from the integration, so previews migrate their own copy.
- Better Auth trusts the deployment's own URLs (`VERCEL_URL`, `VERCEL_BRANCH_URL`, production URL),
  so previews work without setting `BETTER_AUTH_URL`.
- Students have no accounts. The start page stores the email their report goes to and puts a
  random token in an httpOnly cookie (only its SHA-256 is in the database).
- Staff sign-in is limited to `@medtech.tn` by default, and staff cannot sign up themselves: add
  them with `pnpm --filter @quiz/db add-staff <email> <advisor|dean|admin|researcher>` against
  the right `DATABASE_URL`.

Project settings to check once (Vercel dashboard):

1. **Settings → Build and Deployment → Root Directory** = `apps/web`. Leave the build command on
   its default; `vercel.json` sets it.
2. **Storage**: the Neon database is connected to the project for Production and Preview, with
   "create a branch for each preview deployment" on. This provides `DATABASE_URL` and
   `DATABASE_URL_UNPOOLED`.
3. **Settings → Environment Variables**:
   - `BETTER_AUTH_SECRET`: a long random value (`openssl rand -base64 32`), a different one for
     Production and Preview. Required.
   - `BETTER_AUTH_URL`: the production URL, for Production only.
   - The Microsoft keys below once the app registration exists.

Only synthetic data on Vercel until the INPDP transfer authorization is granted (see
`docs/design.md`).

## Single sign-on for staff (optional, Microsoft 365)

Students never sign in. Staff can use the email code; Microsoft sign-in is a convenience for
them (MedTech email is Microsoft 365). Register an app in Microsoft Entra (https://entra.microsoft.com → App registrations →
New registration):

- Supported account types: "Accounts in any organizational directory" (multitenant), unless SMU IT
  registers it inside the medtech.tn tenant, in which case "this organizational directory only".
- Redirect URI (Web): `https://<production-domain>/api/auth/callback/microsoft`, plus
  `http://localhost:3000/api/auth/callback/microsoft` for local testing.
- Certificates & secrets → New client secret.
- Set `AUTH_MICROSOFT_CLIENT_ID`, `AUTH_MICROSOFT_CLIENT_SECRET`, and `AUTH_MICROSOFT_TENANT_ID`
  (the medtech.tn tenant id if registered there; leave empty for `organizations`).

If the medtech.tn tenant blocks user consent, SMU IT must grant admin consent for the app's
`openid`, `profile` and `email` permissions. Every account must still match `@medtech.tn`.

## Email (staff codes and reports)

Staff codes, and from phase 4 the students' reports, are sent with Resend (`RESEND_API_KEY`,
`EMAIL_FROM`). Resend only delivers to any address once a sending domain is verified (for
example a subdomain of medtech.tn, set up with IT). Locally the code prints in the terminal.
