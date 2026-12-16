# MedTech specialization quiz

A responsive web app that helps MedTech (SMU) pre-engineering students explore which
specialization fits them: **Software Engineering**, **Computer Systems Engineering** or
**Renewable Energy Engineering**. About 16 minutes, no maths, a clear personal report.

Works on phones, tablets and computers. English and French.

## Quick start

```bash
corepack enable          # gives you the pnpm version pinned in package.json
pnpm install
cp .env.example apps/web/.env.local   # see docs/setup.md
pnpm db:up && pnpm db:migrate
pnpm dev                 # http://localhost:3000
pnpm check               # types, lint, formatting, translations, unit tests
pnpm test:e2e            # Playwright + axe at phone, tablet and desktop sizes (after pnpm build)
```

Requirements: Node 22.12+, pnpm 10, Docker (for the local database from phase 1), and
uv + Python 3.12 for the `ml/` lab (from phase 2).

## Working with Claude Code

Open the repo in Claude Code. It reads `CLAUDE.md` automatically.

- `/start-phase` picks up the next phase from `docs/phases.md`, branches and plans it.
- `/new-screen` builds a page following the SMU/MedTech brand guide.
- `/ship` runs the checks, reviews and opens a pull request.
- Subagents: `brand-ui-reviewer`, `engine-guardian`, `privacy-security-reviewer`, `fr-translator`.
- Hooks format every edited file and block edits to secrets, model files and applied migrations.

## Docs

- [Build phases](docs/phases.md)
- [Setup guide](docs/setup.md): local database, Vercel, Neon, sign-in providers
- [Technical design](docs/design.md) and [product plan](docs/product.md) (summaries)
- [Brand and UI guide](docs/brand.md)
- [Architecture decisions](docs/adr/)
