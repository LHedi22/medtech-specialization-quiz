# MedTech specialization quiz

A responsive web app (phones, tablets, laptops; no native app) that helps MedTech (SMU, Tunis)
pre-engineering students explore Software Engineering (SE), Computer Systems Engineering (CSE)
and Renewable Energy Engineering (RE). A ~16-minute, ~119-item questionnaire produces a report
with a percentage per program, a personality profile and careers to explore.

Before changing code, read the doc that covers the area you are touching:

- `docs/phases.md`: the build plan. Find the current phase and work only on its unchecked items.
- `docs/design.md`: architecture, data model, engine, API, security (summary of the full design doc).
- `docs/product.md`: what the test measures and why (summary of the product plan).
- `docs/brand.md`: SMU/MedTech visual identity and UI rules. Read before any UI work.

## Commands

- `pnpm install` once; `pnpm dev` runs the web app on http://localhost:3000
- `pnpm check` = typecheck + lint + format check + i18n check + unit tests. Run before every commit.
- `pnpm test` (Vitest, all packages), `pnpm test:e2e` (Playwright + axe, needs a build or dev server)
- `pnpm format` to fix formatting
- `pnpm db:up` (local Postgres in Docker), `pnpm db:generate`, `pnpm db:migrate`
- `pnpm test:ml` (Python parity tests in ml/); `pnpm parity:write` after any engine or model change

## Layout

```
apps/web/          Next.js 16 app (pages, API route handlers, dashboard). Has its own CLAUDE.md.
packages/engine/   scoring + ML inference, pure TypeScript
packages/report/   report builder + PDF (phase 4)
packages/content/  item bank (instruments/*.json), report sentences, Zod schemas
packages/db/       Drizzle schema, migrations, seed (phase 1)
ml/                offline Python lab: training, evaluation, model export (phase 2+)
models/            exported model JSON, one file per version
docs/              phases, design, product, brand, ADRs
```

## Rules

- `packages/engine` is pure: no I/O, no `Date.now()`, no `Math.random()` (use a seeded RNG), no imports from apps.
- Every API input is validated with Zod; every route handler and server action calls `authorize()`.
- Scoring happens only on the server. The client sends answers, never scores.
- Never log answers, emails, names or report content. Not in console, not in Sentry.
- Never change items, weights or `models/*.json` without a new version and passing parity tests.
- Never edit an applied migration; generate a new one with `pnpm db:generate`.
- All user-facing text lives in the message files (en and fr, same keys). No hard-coded strings in components.
- Scores are never adjusted for seats or capacity. No math, physics or aptitude questions.
- UI must follow `docs/brand.md`: brand tokens from `apps/web/src/app/globals.css` only, Montserrat only,
  mobile-first, 48px minimum tap targets, WCAG 2.2 AA. No default shadcn/Tailwind look, no stock gradients.
- Prefer small, focused files and server components; add a client component only for interaction.
- When unsure about Next.js 16 APIs, read `apps/web/node_modules/next/dist/docs/` instead of guessing.

## Workflow

- One phase (or one slice of a phase) per branch and pull request. Branch names: `phase-N/short-topic`.
- Start in plan mode, get the plan approved, then implement. For the engine, write tests first.
- Tick the items you finished in `docs/phases.md` in the same PR.
- Commits are authored by Hedi. Do not add `Co-Authored-By` or any Claude trailer to commit messages.
- Before merging phases 1, 3 and 6, run `/code-review` and `/security-review`.
- Useful project tools: `/start-phase`, `/ship`, `/new-screen` skills and the subagents in `.claude/agents/`.
