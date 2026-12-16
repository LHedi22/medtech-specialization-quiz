# Technical design (summary)

Full document: https://claude.ai/artifact/QcUogfwZh3tEeN37krjHRC. This file keeps the parts
Claude Code needs while coding. If they disagree, the full document wins; update this file.

## Goals

- Fast: first screen under 1.5s on a mid-range phone over 4G; answer taps under 100ms; report
  within 2s of the last answer.
- Easy: one question per screen, autosave, resume on any device, English and French, one-handed.
- Secure: no student accounts (an email for the report plus a private cookie), staff sign-in and roles, encryption, audit log, no answers visible to staff without consent.
- Evidence-based: every score is a reproducible calculation from versioned models with tests.
- Non-goals: no aptitude/maths testing, no grades, no LLM-written report text, no capacity
  adjustment, no native apps.

## Stack

| Area        | Choice                                                                                         |
| ----------- | ---------------------------------------------------------------------------------------------- |
| App         | Next.js 16 (App Router), React 19, TypeScript strict, Tailwind 4                               |
| Hosting     | Vercel, functions pinned to `fra1`; Docker fallback on a Tunisian host                         |
| Database    | Neon Postgres (aws-eu-central-1) via Vercel Marketplace, Drizzle ORM                           |
| Validation  | Zod (API input, content files, report snapshots)                                               |
| Auth        | Students: none, an httpOnly attempt cookie. Staff: Better Auth email code (Entra SSO optional) |
| i18n        | next-intl, en + fr at launch, Arabic-ready (RTL)                                               |
| Other       | Upstash Redis (rate limits), Resend (email), Sentry EU, @react-pdf/renderer                    |
| ML training | Python 3.12, scikit-learn, statsmodels, pandas, uv, in `ml/`, offline                          |
| Inference   | Pure TypeScript in `packages/engine`, parameters from `models/*.json`                          |

## Data model (tables)

- Identity and consent: `user` (role: student, advisor, dean, admin, researcher), `cohort`,
  `consent` (append-only: test, contact, research).
- Versioned content: `instrument_version`, `item`, `item_text`, `report_sentence`, `occupation`.
- Attempts: `attempt` (status in_progress/submitted/scored/flagged/abandoned), `answer`
  (PK attempt_id + item_id, upserted in batches).
- Results: `result` (immutable JSON snapshot with model version), `share_grant`,
  `advising_request`, `feedback`, `choice`, `followup` (keyed by research code).
- Models and ops: `model_version`, `research_link` (separate schema), `audit_log`, `export_job`.

## Engine pipeline (pure function of answers + model file)

1. Response quality: time, straight-lining, consistency (rules at launch, Isolation Forest later).
2. Scale scoring: interests 0/50/100 means, scenarios, values, IPIP-50 percentiles, SEM per scale.
3. Feature vector: 6 RIASEC + 3 program areas + 3 scenarios + 3 values (personality 0% by default).
4. Program fit: M0 prototype classifier with block weights 45/40/15 and softmax shares; M0.1
   shrinkage toward current students (lambda capped at 0.5); M1 elastic-net multinomial LR later.
5. Uncertainty: 200 bootstrap resamples, 80% intervals; close call, flat profile, interest level.
6. Minors and careers: cohort-standardized minor scales; careers by Pearson similarity to O*NET
   RIASEC, plus program fit, diversified with MMR.
7. Explanations: exact per-feature contributions to each program's logit.

Model gates before shipping: log-loss 5% better, ECE under 0.05, 80% retest stability, gender
equalized-odds gap under 0.10, human sign-off. TypeScript/Python parity within 1e-9.

## API

Versioned REST under `/api/v1`, Zod schemas, RFC 9457 problem details, idempotency keys. Order in
every handler: rate limit, identify (staff session or participant cookie), authorize role and
consent, validate, act, audit.
Key routes: `GET instrument/current`, `POST consents`, `POST attempts`, `PUT attempts/{id}/answers`,
`POST attempts/{id}/submit`, `GET results/{id}` and `/pdf`, shares, advisor and admin stats.

## Frontend and performance

Pages: `/[locale]` landing (static), `/consent`, `/test` (client island), `/report/[id]` (from
snapshot), `/advisor`, `/admin`. Budgets: LCP under 1.5s, INP under 100ms, test page JS under
120KB, item bank under 40KB per language. WCAG 2.2 AA, axe in CI.

## Security and privacy

Server-side `authorize(user, action, resource)` everywhere, Postgres RLS as a second line, CSP
with nonces, httpOnly SameSite cookies, rate limits, immutable results, audit log for staff reads.
INPDP: processing declaration and authorization to transfer data to the EU before any real
student data reaches Vercel. Retention: identified answers 2 years, audit log 3 years,
anonymous answers never stored.

## Environments

Local (Docker Postgres, synthetic seed) -> Preview per PR (Neon branch) -> Staging -> Production
(Neon main, Frankfurt). CI: install, typecheck, lint, i18n, unit/property tests, parity, migration
check, Playwright + axe on the preview.
