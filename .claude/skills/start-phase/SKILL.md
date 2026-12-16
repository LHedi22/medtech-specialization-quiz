---
name: start-phase
description: Start work on a build phase from docs/phases.md. Use when the user says "start phase N", "next phase" or "/start-phase".
---

# Start a phase

1. Read `docs/phases.md`. Use the phase number given as an argument, or the first phase with
   unchecked items. Read the docs that phase depends on (`docs/design.md`, `docs/product.md`,
   `docs/brand.md` for UI work).
2. Make sure the tree is clean and up to date: `git status`, then `git switch main && git pull`.
3. Create a branch `phase-N/<short-topic>`. If the phase is large, pick a coherent slice of its
   unchecked items for this branch and say which ones.
4. Write a plan: files to add or change, data shapes, tests to write first, and the "Needs from
   Hedi" items that block anything. Present it and wait for approval before writing code.
5. After approval, implement in small commits (no Claude trailers). For engine or scoring work,
   write the tests first. For UI, follow `docs/brand.md` and check 360/768/1280px.
6. Tick the finished items in `docs/phases.md`, then suggest running `/ship`.
