# ProofReady

ProofReady turns scattered security evidence into readiness per framework, ranked gaps and questionnaire answers that never claim more than the evidence proves.

Live: https://proofready.vercel.app (no account needed). All sample data is synthetic.

## Run it

Needs Node 24 and a Postgres database.

```bash
npm install
node --env-file=.env.local scripts/db-setup.mjs   # safe to run twice
npm run dev
```

`.env.local` needs `DATABASE_URL`. For the live model add `GROQ_API_KEY`, `AI_MODEL` and `AI_MODEL_FAST`; `GROQ_BACKUP_API_KEY` is optional. Without a model key the local engine answers. Never commit this file.

## Check it

```bash
npm test                          # worked examples for the calculations
npm run eval                      # 12 AI cases with known answers
npx playwright test               # claims F1 to F9
node scripts/check-routes.mjs     # all routes
```

Results are written to `public/evidence/` and shown at `/features` and `/audit`.

## Deploy

Set the same variables in Vercel, then run `vercel deploy --prod`. The region is Dublin (`dub1`), next to the database in Ireland.

## How it is built

- `lib/rules.ts`: every score, date, rank and Yes. Pure code.
- `lib/seed.ts`: rules R1 to R14 and the sample company.
- `lib/agents.ts`: the agent registry.
- `lib/ai`: model calls and the local engine.
- `lib/db`: private sandboxes and the hash-chained log.

## Limits

Not an audit, a certification or legal advice. The demo has no login and uses a subset of controls and a fixed date, 26 Dec 2026. Personal names are not masked.

## Testing behind a broken DNS route

If your DNS returns an address you cannot reach, set `EDGE_IP` to a working address of the same host. The hostname and TLS checks do not change.
