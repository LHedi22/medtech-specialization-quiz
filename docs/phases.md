# Build phases

About nine weeks for one developer with Claude Code. Each phase ends with something deployable
and a merged pull request. Tick items as they land (in the same PR that ships them).

Week counts are estimates. Set real dates once the dean confirms the choice deadline. If time is
short, cut phase 5 down to the advising list and the overview page.

**How to run a phase with Claude Code**

1. `git switch main && git pull`, then in Claude Code run `/start-phase N`.
2. Review the plan it proposes (plan mode), adjust, approve.
3. Let it implement in small commits. For engine work it writes tests first.
4. Run `/ship` to check, push and open the PR. Review the Vercel preview on your phone too.
5. For phases 1, 3 and 6, run `/code-review` and `/security-review` before merging.

---

## Phase 0: Environment (done in the first PR)

- [x] pnpm monorepo, TypeScript strict, Prettier, ESLint, Vitest (+ fast-check), Playwright + axe
- [x] Next.js 16 app with Tailwind 4 and the SMU/MedTech design tokens (`docs/brand.md`)
- [x] CLAUDE.md files, `.claude/` settings, hooks, subagents and skills
- [x] GitHub Actions CI, PR template, Dependabot
- [x] This phases doc, design/product summaries, ADR 0001

**Exit:** `pnpm check` and CI are green; the brand preview page renders at 360px and 1280px.

## Phase 1: Foundation (weeks 1-2)

Goal: a student can land, switch language, type the email their report goes to and reach an
empty test page, on a real deployment with a real database. Students never sign in.

- [x] next-intl routing `/en` and `/fr`, locale detection, language switch that keeps the page
- [x] App shell: header with logo and language switch, footer, skip link, 404 and error pages
- [x] UI primitives in `src/components/ui/`: Button, Link, Card, Field, Toggle, ProgressBar, Badge
- [x] Landing page: purpose, three principles (no maths, 16 minutes, your data stays yours), start CTA
- [x] `packages/db`: Drizzle schema for identity and consent (`user`, `cohort`, `consent`,
      `audit_log`) and attempts (`attempt`, `answer`), first migration, seed script
- [x] Local Postgres via `docker compose`; Neon (Frankfurt) through the Vercel Marketplace
- [x] Better Auth for staff only: 6-digit email code (Microsoft SSO optional), SMU domain
      restriction, no self sign-up (`add-staff` script), roles and one `authorize()` helper
- [x] No student accounts: start page with email + consent, attempt created server-side, private
      httpOnly cookie holding a random token (SHA-256 in the database), `participant` actor
- [x] Vercel project pinned to `fra1`, preview per PR with a Neon branch, migrations on deploy
- [x] Playwright: landing, language switch, start flow, staff sign-in page, axe at 360/768/1280px

**Needs from Hedi:** `BETTER_AUTH_SECRET` in Vercel. Microsoft Entra is optional (staff only).
**Exit:** preview deployment works on a phone; a student starts with only an email.

## Phase 2: Content and engine (weeks 2-4)

Goal: every item, sentence and score exists as versioned data, and the engine turns answers
into a correct, explainable result.

- [x] `packages/content`: item bank JSON + Zod schema, en and fr, tags hidden from students
      (`instruments/0.1.0-draft.json`, 119 items; wording still a draft, see below)
- [x] Report sentence bank with conditions and research/advice markers
- [x] O*NET occupation seed with RIASEC profiles, program and minor tags (approximate profiles; check against O*NET)
- [x] Engine steps 1-5 and 7 with model M0 (quality rules, scale scoring, features, prototype
      softmax, bootstrap intervals, special cases, minors, explanations)
- [ ] Engine step 6 careers (needs the O*NET seed) and IPIP percentiles (needs published norms)
- [x] Property tests (shares sum to 1, monotonic, order-invariant) and the first 6 golden personas
- [ ] Grow golden personas to 50, reviewed by Hedi and the psychologist; 100% engine branch coverage
- [x] `ml/` skeleton (uv, Python 3.12): Python reference scorer and parity fixtures
      (TypeScript vs Python within 1e-9, in CI)
- [ ] `ml/` synthetic cohort generator

**Needs from Hedi:** review the draft wording in both languages (especially French and the
pre-engineering course list); program heads to confirm the three M0 prototypes in
`models/share-m0-0.1.0.json`; a published French IPIP-50 version if the psychologist has one.
**Exit:** 100% branch coverage on `packages/engine`; parity tests green in CI.

## Phase 3: Test runner (weeks 4-5)

Goal: the 16-minute test is pleasant on a phone, survives bad connections and resumes anywhere.

- [x] Consent on the start page: required test consent plus optional research and contact
      toggles, one versioned row each
- [x] Profile questions, then one question per screen for every format (tri, Likert, pick-one,
      pick-two, rate-set), seeded randomization, per-part progress, back to change an answer
- [x] Keyboard (1-5, arrows), 48px targets, no visible timer
- [x] Swipe gestures (left for next once answered, right for back)
- [x] Answer queue kept on the device (localStorage), batched saves (20 per request), every
      answer validated on the server, resume where you stopped on the same device
- [ ] Resume on another device (needs a link sent by email, phase 4), IndexedDB if needed
- [x] Submit (all items required), results preview from the M0 model on the done page
- [x] Retake from the results page (new attempt, same email and consent choices)
- [ ] Quality flags shown to staff, per-IP rate limits (Upstash)
- [ ] Installable web app (Serwist) with offline page

**Exit:** a full test on a mid-range phone over throttled 4G with no lost answers; INP under 100ms.

## Phase 4: Report and PDF (week 6)

- [x] Report builder: levels, sentence selection, slot filling, Zod-validated snapshot
- [x] Report page with the nine blocks, program colours, accessible SVG charts
- [x] PDF route with `@react-pdf/renderer`, embedded Montserrat, version footer
- [x] Share grants for advisors, helpfulness rating
- [x] Report PDF emailed to the student after submit (SMTP_URL, e.g. a Gmail no-reply with an app password, or Resend)

**Exit:** the plan's sample report renders identically on web and PDF in both languages.

## Phase 5: Staff side (week 7)

- [x] Advisor list and shared report view (only reports students shared; the contact consent covers one follow-up email, not advisor contact)
- [x] Dean overview at /staff/overview: completion, top pick, mean share, expected demand, weekly starts; groups under 5 hidden with secondary suppression. Computed live (small cohorts), not from nightly views
- [x] Audit log viewer at /staff/audit (admins)
- [x] Recommended vs chosen program on the overview, from the registrar import (cells under 5 hidden)
- [x] Registrar choice CSV import at /staff/import (admins; EN/FR names, comma or semicolon; choices deleted after 2 years) and overview CSV export with 1-hour signed links

## Phase 6: Hardening and pilot (weeks 8-9)

- [x] CSP (without nonces: they would drop the static shells cacheComponents relies on), security headers, rate limits (Upstash when connected, in-memory otherwise), role x route tests
- [x] k6 load test (150 students for 20 minutes, `load/README.md`) and accessibility pass (axe on every public screen, focus rings, 48px targets, 200% text, branded 404)
- [x] Sentry EU (errors only, no personal data: user, query strings, emails and breadcrumbs are scrubbed); alert rules are set in Sentry
- [x] Retention and follow-up cron jobs (daily Vercel Cron; the follow-up sends only once email (SMTP_URL or Resend) and APP_URL are set)
- [x] Pilot banner on (EN/FR; `PILOT_BANNER=off` hides it after a redeploy)
- [ ] Think-aloud with 5 students, fixes

**Needs from Hedi / the university:** INPDP declaration and transfer authorization (or the Docker
fallback on a Tunisian host); psychologist sign-off.
**Exit:** pilot opens only when INPDP, think-aloud and psychologist sign-off are all done.

## Phase 7: ML lab (from the pilot onward)

- [ ] Reliability and item response theory reports after the first 100 tests
- [ ] Sanity-check prototype update (M0.1) with its model card
- [ ] Isolation Forest quality model and student archetypes after the pilot
- [ ] Outcome model M1 after the one-year follow-up
