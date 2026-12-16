# Documentation project instructions

## About this project

- Public developer docs for the KryptaPay API and user guide of the client dashboard, built on [Mintlify](https://mintlify.com).
- Pages are MDX files with YAML frontmatter; navigation, theme and redirects live in `docs.json`.
- `openapi.json` is **generated** by `npm run openapi` from the kryptapay-api internal spec. Never edit it by hand: change `scripts/openapi.config.mjs` and regenerate. See `README.md`.

## Terminology

- "Payin" (collecting money) and "payout" (sending money) — not "deposit" or "withdrawal". "Deposit" only names the `/v1/deposits` flow (bank wire or stablecoin funding of a wallet).
- "Stablecoin", never "crypto", in prose, examples, URLs and values.
- "Network" for a Mobile Money operator, bank rail or chain code (`MTN_BJ`, `BANK_EUR`, `TRON`). Don't name the payment aggregators KryptaPay routes through.
- "Sandbox" and "Production" for environments; keys are `kp_sandbox_…` and `kp_live_…`.
- Sandbox base URL: `https://staging.api.krypta-pay.com`. Production: `https://api.krypta-pay.com`.

## Style preferences

- English only.
- Use active voice and second person ("you").
- Keep sentences concise — one idea per sentence.
- Use sentence case for headings. No `# H1` in pages: the frontmatter `title` is the H1.
- Bold for UI elements: **Developers → API keys**.
- Code formatting for fields, codes, headers, paths and commands.
- Amounts in examples are decimal strings (`"5000"`), references look like `tx_…`.

## Content boundaries

- API guides and API reference: document only what an API-key integration can use. Dashboard-only, admin and internal routes stay out.
- `dashboard/` is the user guide of the client dashboard (kryptapay-web). It describes screens, never routes. Use the exact English labels of `kryptapay-web/messages/en.json`, and document a screen only once it is on `main` in kryptapay-web. The back-office (kryptapay-admin) stays out.
- In `dashboard/`, keep the dashboard's own words (**Deposit**, **Withdrawal**, **Payment**) when naming what the user sees. The role table in `dashboard/team.mdx` mirrors `kryptapay-api/src/lib/permissions.ts`.
- Don't expose provider/aggregator names, `providerRef`, routing flags or internal infrastructure.
- Every behavior stated must match kryptapay-api. Check the route code before documenting a status code, error code or limit.
- Never explain internal business reasons. Example: funds from a conversion into a fiat currency can be paid out 24 hours later ("available for payout on …"); the docs state the rule, never why.

## Contracts with the API

These pages are public contracts: integrators build against them.

- **Sandbox test numbers** (`testing.mdx`) mirror `kryptapay-api/src/lib/sandboxScenarios.ts`. A suffix is never reassigned; a new scenario takes a free suffix, in the same release as the API change.
- **Failure codes** (`errors.mdx`, "Failure codes") mirror `kryptapay-api/src/lib/failureCodes.ts`. One catalogue only: other pages link to it. `failureReason` is always the standard French label of the code, never a provider message.
- **Error codes** are never renamed or given a new meaning. A failure code never reuses an API error code name with another meaning.
- **Deprecated paths** stay documented as deprecated until their cutoff (`POST /v1/payins/checkout` until 2027-01-01), then are removed with `docs.json` and `openapi.json` in one PR.

## Publishing

- Merging into `main` publishes the docs. There is no test branch.
- Document a change only once it is **in production** in kryptapay-api. A docs PR for an API change waits until the API release is merged into `main` and deployed.
- Regenerate `openapi.json` (`npm run openapi`) from the API version that is actually deployed, then run `npm run check`.
- Every PR links a ticket: a line starting with `Ticket: https://trello.com/c/<id>`, or `Closes`, `Fixes` or `Refs` followed by the issue (an issue in another repo is written `KryptaPay-Bj/kryptapay-api#n`).
- The reasons behind API rules are in [kryptapay-api/docs/decisions](https://github.com/KryptaPay-Bj/kryptapay-api/tree/test/docs/decisions). Read the relevant decision before documenting a rule.
