# ML lab

Offline Python lab for the quiz. Nothing here runs in production: models are exported as JSON
into `../models/` and evaluated by the TypeScript engine (`packages/engine`).

```bash
cd ml
uv run pytest            # parity with the TypeScript engine, later: evaluation and fairness gates
```

- `quizml/m0.py`: reference implementation of the launch share model M0.
- `fixtures/m0-parity.json`: 1,000 profiles scored by the TypeScript engine. Regenerate with
  `pnpm parity:write` after any engine or model change; CI checks both sides.

Coming next (see `docs/phases.md`): synthetic cohort generator, reliability and item response
theory reports, M0.1 prototype shrinkage, and later the M1 outcome model.
