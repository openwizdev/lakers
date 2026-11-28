# Lakers

A phone-first Lakers web app, built by an OpenWiz fleet. The spec issue is the plan; each ticket names its owned paths. Words mean what [GLOSSARY.md](GLOSSARY.md) says.

## Start here

- The fleet skills read the project's settings in [`docs/agents/`](docs/agents/). Read `fleet.md` before building or reviewing.
- Everything here is public. Before any public write (commit, branch, pull request, issue, comment), keep out home folders, thread or loop ids, tokens, real email addresses and anyone's exact words from a decision. CI's `privacy` job checks the tree and pull request text.

## Stack

TypeScript, React and Vite for the app; Vitest for tests; ESLint for lint; Cloudflare Pages Functions (`functions/`) for the cached data API. Charts are hand-made SVG. The spec lists the approved dependencies; ask before adding any other.

## Commands

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

Node 24. CI runs the full set on every pull request; until the scaffold ticket lands there is no `package.json` and CI's `test` job reports that and passes.

## Data rules

- Free public sources only, fetched by the server functions, cached, and cross-checked between two sources. No paid feed, no API key.
- Tests and screenshots use the synthetic fixtures in `src/contract/fixtures/`, never live responses.
- Betting and fantasy insights carry a visible *not advice* label. No sportsbook links, odds feeds or bet placing.

## Approvals

Each gate and its approver is a row of [Approval rules](docs/agents/fleet.md#approval-rules).
