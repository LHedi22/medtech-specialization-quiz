# Load test (k6)

Simulates a cohort taking the questionnaire at once: 150 students arrive over 3 minutes, then
150 keep taking it for 20 minutes. Each one opens the landing and start pages, starts with a
throwaway `@example.test` email, answers all items in batches of 10 at about 8 seconds per item,
submits, opens the report and downloads the PDF.

## Run it

1. Install k6: https://grafana.com/docs/k6/latest/set-up/install-k6/
2. `pnpm load:prepare` (writes `load/answers.json` from the current item bank)
3. `BASE_URL=https://<preview-url> pnpm load:test`

Point it at a Vercel preview, not production: the script refuses the production address
unless `ALLOW_PROD=1`. Vercel previews sit behind Vercel login: create a "Protection Bypass for Automation" secret
(Vercel, Settings, Deployment Protection) and pass it as `VERCEL_BYPASS=<secret>`.

Knobs: `STUDENTS` (150), `RAMP` (3m), `HOLD` (20m), `THINK` seconds per item (8), and `PACE`,
which multiplies every pause (`PACE=0.05` gives a one-minute smoke run).

## From GitHub

Add the bypass secret as the repository secret `VERCEL_BYPASS`, then Actions, "Load test",
"Run workflow" with the preview URL. The summary is attached to the run.

## Pass criteria

Under 1% failed requests and 99% of checks passing; p95 page 1.5 s, save 0.8 s, submit 2 s,
PDF 4 s. k6 exits non-zero when a threshold fails.

## Rate limits

All virtual users share one IP, like a class behind the campus network. Starting is limited to
300 per IP per 10 minutes, so a run with many more starts than that will see "busy" errors.
That is the limit working, not a capacity problem.

## Clean up

Load-test attempts use emails `load-...@example.test`. Delete them afterwards (answers,
consents and results go with them):

```sql
DELETE FROM attempt WHERE email LIKE 'load-%@example.test';
```
