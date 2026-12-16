---
name: ship
description: Check, commit, push the current branch and open a pull request. Use when the user says "ship", "open a PR" or "/ship".
---

# Ship the current branch

1. Run `pnpm check`. If anything fails, fix it and re-run only what failed. Do not continue red.
2. If UI changed, run `pnpm test:e2e` and use the `brand-ui-reviewer` subagent. If auth, routes or
   the schema changed, use `privacy-security-reviewer`. If scoring changed, use `engine-guardian`.
   Fix what they find or list it in the PR.
3. Make sure `docs/phases.md` ticks match what this branch delivers.
4. Commit with a clear message in the imperative mood. Commits are authored by Hedi; do not add
   `Co-Authored-By` or any Claude trailer.
5. Ask before pushing, then `git push -u origin HEAD`.
6. Open the PR with `gh pr create`, filling `.github/pull_request_template.md`: what changed, how
   to test (including on a phone), screenshots for UI, the phase items it closes.
