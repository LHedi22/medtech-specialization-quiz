---
name: new-screen
description: Build a new page or screen in the web app following the SMU/MedTech brand guide. Use when asked to add a page, screen, view or major component.
---

# Build a screen the MedTech way

1. Read `docs/brand.md`, `apps/web/CLAUDE.md` and the tokens in `apps/web/src/app/globals.css`.
2. Decide the one primary action of the screen and what a student must understand in 5 seconds.
3. Sketch the layout mobile-first (360px), then how it expands at 768px and 1280px.
4. Build with Server Components; reuse primitives from `src/components/ui/` before making new ones.
5. Put every string in `messages/en.json` and `messages/fr.json` (ask `fr-translator` for French).
6. Use only token classes (`bg-teal`, `text-navy`, `rounded-xs`, `.btn-primary`, `.eyebrow`).
   No raw hex, gradients, emoji or default shadcn styling.
7. Add a Playwright test in `apps/web/e2e/` that visits the page at the three widths and runs axe.
8. Run the dev server, take screenshots at 360px and 1280px, look at them, and refine spacing and
   hierarchy until it looks calm and intentional. Then run `brand-ui-reviewer`.
