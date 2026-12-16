# ADR 0001: Stack, hosting and web-only delivery

- Status: accepted
- Date: 2026-12-16

## Context

The quiz must work on students' phones and on lab PCs, be fast and secure, and be maintainable by
one student developer working with Claude Code. Hedi asked for a responsive web app, not a native app.

## Decision

- One Next.js 16 + TypeScript app in a pnpm monorepo, hosted on Vercel with functions in `fra1`.
- Postgres on Neon (Frankfurt) with Drizzle; Better Auth for sign-in; next-intl for en/fr.
- Scoring and ML inference in pure TypeScript (`packages/engine`); training offline in Python.
- No native apps. The web app is responsive and installable (PWA) for phones.
- UI follows the SMU/MedTech identity documented in `docs/brand.md`.

## Consequences

- A single language and runtime in production; parity tests keep Python and TypeScript aligned.
- INPDP transfer authorization is required before real student data goes to Vercel; the app keeps
  no Vercel-only dependencies in its core so it can run in Docker on a Tunisian host instead.
