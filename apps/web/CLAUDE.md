@AGENTS.md

# Web app rules

- Read `../../docs/brand.md` before building or restyling any screen.
- Routes live under `src/app/[locale]/`. Text comes from `messages/{en,fr}.json` through next-intl.
- Server Components by default. Client Components only for interaction (test runner, toggles, menus).
- Style with Tailwind utilities built on the tokens in `src/app/globals.css` (`bg-teal`, `text-navy`,
  `rounded-xs`, `.btn-primary`, `.eyebrow`...). Never write raw hex values in components.
- Design mobile-first at 360px, then check 768px and 1280px. One primary action per screen.
- Reusable UI primitives go in `src/components/ui/`; screen-specific pieces stay next to their route.
- Every interactive element: visible focus, a label for screen readers, at least 48px tall.
- Keep the test page lean: no chart library, no heavy animation, JS under 120 KB compressed.
- Add or update a Playwright test in `e2e/` for every new page, with an axe accessibility check.
