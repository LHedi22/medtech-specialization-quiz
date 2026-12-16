# Brand and UI guide

The app should feel like it belongs to SMU / MedTech: same colours, same typeface, same small
signature details as smu.tn, but calmer and more focused, because a student is answering 119
questions on a phone. Minimal, slick, clear, never a generic template.

## Source

Extracted from the live CSS of https://www.smu.tn/medtech and its program pages on 2026-12-16.
If SMU's communication office provides an official brand book, it wins over this file.

## Colours

| Token (Tailwind) | Hex       | Where smu.tn uses it                           | Our use                                      |
| ---------------- | --------- | ---------------------------------------------- | -------------------------------------------- |
| `teal`           | `#057999` | Bootstrap `--primary`: buttons, links, banners | Primary actions, links, progress, SE program |
| `teal-logo`      | `#0083A9` | The MedTech logo                               | Logo only                                    |
| `navy`           | `#203549` | Headings, top bar, overlays                    | Headings, dark surfaces, header              |
| `sky`            | `#0090C0` | Secondary blue accents                         | Focus ring                                   |
| `orange`         | `#F39313` | "Apply now" CTA, hero shape                    | One highlight per screen, CSE program        |
| `yellow`         | `#FFD200` | Bootstrap `--secondary`                        | Small highlights on navy only                |
| `green`          | `#006450` | Admissions band, active sidebar item           | Success, selected states, RE program         |
| `ink`            | `#212529` | Body text                                      | Body text                                    |
| `muted`          | `#5B6B7A` | Navy at 60-70% opacity                         | Secondary text (AA on white)                 |
| `mist`           | `#F6F6F6` | Section backgrounds                            | Section and card backgrounds                 |
| `line`           | `#DFE5EA` | Hairlines                                      | Borders, dividers                            |
| `danger`         | `#B42318` | Not on smu.tn                                  | Form errors only                             |

Contrast rules: orange and yellow are fills, never text on white (they fail AA). Text on orange is
`navy-900`. Teal, navy, green and ink pass AA on white. Program colours never carry meaning alone:
always pair with the program name or initials.

## Typography

- Montserrat only (Google Fonts, self-hosted through `next/font`), weights 400, 500, 600, 700.
- Headings 600, navy, slight negative tracking on large sizes (`text-display`).
- Section eyebrows: uppercase, 600, wide tracking, preceded by a 3px vertical rule (`.eyebrow`).
  This mirrors the white rule before the uppercase titles in smu.tn banners.
- Body 16-18px, line height 1.5, max ~65 characters per line.

## Shape and space

- Buttons: 3px corners (`rounded-xs`) like smu.tn, at least 48px tall, semibold label.
- Cards and inputs: 6px (`rounded-sm`), 1px `line` border, no heavy shadows.
- Generous white space, 4px spacing grid, content max width 64rem.

## Logo

- `apps/web/public/brand/medtech-logo.png` (teal, for light backgrounds) and
  `medtech-logo-white.png` (for navy/teal backgrounds). Source files are 220x89 px; display at
  44px height or less to stay sharp. Ask the communication office for an SVG before launch.
- Keep clear space of at least the height of the "SMU" box around the logo. Never recolour,
  stretch or place it on photos without an overlay.

## What makes it ours, not generic

- The vertical-rule eyebrow, crisp 3px corners and Montserrat set the SMU tone.
- Each program owns a colour (SE teal, CSE orange, RE green) used consistently in the progress
  bar per part, the result bars and the report.
- One question per screen, big tap targets, answer by tap or keyboard (1-5), instant feedback.
- Motion is subtle: 150-420ms rises and fades, respecting reduced-motion.
- No stock illustrations, no gradients, no emoji, no glassmorphism, no default shadcn styling.

## Responsive targets

Design at 360px first, then 768px and 1280px. The test runner keeps the answer options in the
thumb zone on phones and centres a 40rem column on desktop. Every page is checked at the three
widths in Playwright.
