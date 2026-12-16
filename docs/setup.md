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

Sign in with any email (leave `ALLOWED_EMAIL_DOMAIN` empty locally, or set your university
domain). Without `RESEND_API_KEY` the 6-digit code is printed in the `pnpm dev` terminal.

## Vercel and Neon (Hedi, once)

1. On vercel.com: **Add New → Project**, import `LHedi22/medtech-specialization-quiz`,
   set **Root Directory** to `apps/web`. Framework is detected as Next.js. `vercel.json` already
   pins functions to `fra1` (Frankfurt).
2. In the project: **Storage → Create Database → Neon**, region **Frankfurt (aws-eu-central-1)**.
   Enable "Create a database branch for each preview deployment". This sets `DATABASE_URL`.
3. **Settings → Environment Variables**: add `BETTER_AUTH_SECRET` (different per environment),
   `ALLOWED_EMAIL_DOMAIN` (SMU's student email domain), and later the SSO and Resend keys from
   `.env.example`. `BETTER_AUTH_URL` is the production URL; previews use their own URL.
4. Run the first migration against Neon: `DATABASE_URL=<neon url> pnpm db:migrate`.
   (Phase 6 moves migrations into the deploy pipeline.)

Only synthetic data on Vercel until the INPDP transfer authorization is granted (see
`docs/design.md`).

## Single sign-on

Ask SMU IT which one students use, then register an app:

- **Microsoft 365 (Entra ID)**: App registrations → New registration; redirect URI
  `https://<your-domain>/api/auth/callback/microsoft`. Set `AUTH_MICROSOFT_CLIENT_ID`,
  `AUTH_MICROSOFT_CLIENT_SECRET`, `AUTH_MICROSOFT_TENANT_ID` (SMU's tenant id).
- **Google Workspace**: Google Cloud console → OAuth client (web); redirect URI
  `https://<your-domain>/api/auth/callback/google`. Set `AUTH_GOOGLE_CLIENT_ID` and
  `AUTH_GOOGLE_CLIENT_SECRET`.

The matching button appears on the sign-in page as soon as its keys are set. Email codes stay as
the fallback. Every account, whatever the method, must match `ALLOWED_EMAIL_DOMAIN`.
