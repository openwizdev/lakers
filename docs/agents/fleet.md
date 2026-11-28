# Fleet settings

The fleet skills read this file. Keep every table's headings, columns and rows unchanged: scripts parse them. When a value changes, run the `setup` skill again or edit the row, and name the source. These settings follow OpenWiz's own ([openwizdev/OpenWiz, docs/agents/fleet.md](https://github.com/openwizdev/OpenWiz/blob/main/docs/agents/fleet.md)) except where a row says otherwise.

## Models

Each role's model, under the models contract (`openwiz.models.v1`). The Builder starts each ticket and the Small builder each ticket with an exact `polish`, `huntr` or `proposal` label; the Orchestrator starts a spec's fleet thread. A pull request is reviewed by the Reviewer, or by the Builder when the Reviewer is of the pull request's builder's family; otherwise the review waits.

| Role | Harness | Model | Effort | `room-cli thread spawn` flags |
| --- | --- | --- | --- | --- |
| Orchestrator | Claude Code | Opus 5.5 | Medium | `--provider claude-code --model claude-opus-5-5 --reasoning-level medium` |
| Builder | Claude Code | Opus 5.5 | Medium | `--provider claude-code --model claude-opus-5-5 --reasoning-level medium` |
| Reviewer | Codex | Sol 6.2 | Medium | `--provider codex --model gpt-6.2-sol --reasoning-level medium` |
| Small builder | follows Builder | | | |
| Fixer | follows Builder | | | |

Source: OpenWiz's Models table: Jake, 2026-11-19 (builders Opus 5.5 Medium, reviewers Codex Sol 6.2 Medium; [private record](https://github.com/jparker2006/ClosedWiz/issues/3065#issuecomment-7031528626)).

**Kept for older skills:** the five tables below, from `## Builder` to `## Fixer`, equal the table above.

## Builder

One per ticket, on its own branch. It never reviews or merges.

| Setting | Value | `room-cli thread spawn` flag |
| --- | --- | --- |
| Harness | Claude Code | `--provider claude-code` |
| Model | Opus 5.5 | `--model claude-opus-5-5` |
| Effort | Medium | `--reasoning-level medium` |

## Builder for small tickets

Tickets with an exact `polish`, `huntr` or `proposal` label use this table.

| Setting | Value | `room-cli thread spawn` flag |
| --- | --- | --- |
| Harness | Claude Code | `--provider claude-code` |
| Model | Opus 5.5 | `--model claude-opus-5-5` |
| Effort | Medium | `--reasoning-level medium` |

## Reviewer for Claude-built

One per pull request, from the other model family than the builder. It reviews the exact head and never edits. If it can't start, the review waits; it is never swapped for another model.

| Setting | Value | `room-cli thread spawn` flag |
| --- | --- | --- |
| Harness | Codex | `--provider codex` |
| Model | Sol 6.2 | `--model gpt-6.2-sol` |
| Effort | Medium | `--reasoning-level medium` |

## Reviewer for GPT-built

The builder's family comes from the ticket's branch-matching `launch-fleet: start checked` record and that exact thread's provider. Unknown or conflicting family waits.

| Setting | Value | `room-cli thread spawn` flag |
| --- | --- | --- |
| Harness | Claude Code | `--provider claude-code` |
| Model | Opus 5.5 | `--model claude-opus-5-5` |
| Effort | Medium | `--reasoning-level medium` |

## Fixer

The fresh builder for the review-loops contract's one fresh round, of the original builder's family.

| Builder family | Harness | Model | Effort | `room-cli thread spawn` flags |
| --- | --- | --- | --- | --- |
| Claude | Claude Code | Opus 5.5 | Medium | `--provider claude-code --model claude-opus-5-5 --reasoning-level medium` |
| GPT | Codex | Sol 6.2 | Medium | `--provider codex --model gpt-6.2-sol --reasoning-level medium` |

## Scheduling

This project runs on spare capacity only: a builder or reviewer starts on a ticket here only when no OpenWiz 0.2.0 ticket can be started, and a running OpenWiz 0.2.0 start always comes first. Source: Jake, 2026-11-28 (spare capacity only, never ahead of OpenWiz 0.2.0 work; [private record](https://github.com/jparker2006/ClosedWiz/issues/3065#issuecomment-7238139123)).

## Loop

- **The safety net:** a full check every 30 minutes; every 10 minutes while GitHub's messages (the repository webhook) are off.
- **A spec's fleet thread:** one per approved spec, checking its spec every 10 minutes.

## Supporting edits

Every ticket may make these edits beside its owned paths without asking:

1. **Its own line in a `(shared)` registry** its ticket names, such as `src/routes.ts`.
2. **Its own evidence folder,** `docs/evidence/<ticket>/`: target pictures, screenshots and their prompts.
3. **Synthetic answers to test fakes its change breaks,** with no assertion change.

Only its own rows and lines. The pull request lists each use with its kind and path, and the reviewer checks it. Still ask first for any contract change in `src/contract/` outside the contract ticket, a workflow, a dependency the spec doesn't name, or another ticket's logic.

## Labels

The triage labels are in [triage-labels.md](triage-labels.md). A fleet adds `held`:

| Label | Means | Put on by | Taken off by |
| --- | --- | --- | --- |
| `held` | The ticket is held: it waits for the user's approval of a changed plan or contract, and never starts while it has this label. It has no ready label while held | `to-tickets`, before it changes an approved plan; `launch-fleet`, when a merge changes a contract the ticket relies on | `to-tickets`, as it puts the ready label back once the new approval is recorded; `launch-fleet`'s `release` line, if it is still on after that |

## Test commands

The full set, in this order. Node 24 (CI pins 24.22.1, as OpenWiz's CI does). Locally, run the red/green proof and the tests your change can affect; CI runs the full set, and its green result at the exact head is the hand-back gate.

- **Test budget:** at most 400 net new test lines per pull request in `**/*.test.ts`, `**/*.test.tsx` and `**/__tests__/**`, as in OpenWiz. Offset the excess with deletions, or write `Test budget allowance: <N> lines. Why: <reason>` in the description; the reviewer checks it.

| # | Folder | Command | CI check |
| --- | --- | --- | --- |
| 1 | root | `npm ci` | `ci` |
| 2 | root | `npm run lint` | `ci` |
| 3 | root | `npm run typecheck` | `ci` |
| 4 | root | `npm test` | `ci` |
| 5 | root | `npm run build` | `ci` |

Until the scaffold ticket adds `package.json`, the `test` job says so and passes. Source: [AGENTS.md, Commands](../../AGENTS.md#commands), and [the CI workflow](../../.github/workflows/ci.yml).

## CI checks

| Check | Runs | Required on |
| --- | --- | --- |
| `ci` | Every job must pass: `test` (commands 1 to 5) and `privacy`; a failed, cancelled or missing job fails it | `main` |

A draft pull request skips `test` and fails `ci`; marking it ready starts a full run. Source: [the workflow](../../.github/workflows/ci.yml) and the repository rulesets "CI must pass" (no bypass, no force-push, no branch deletion) and "Merge queue", as on OpenWiz.

## GitHub identity

| Setting | Value |
| --- | --- |
| Record authors | `openwiz[bot]`, `jparker2006` |
| App identity | off |

`App identity` stays `off`: nothing reads this row yet (OpenWiz #2394). Pushes that change `.github/workflows/` are made as the owner's account, never the App. Source: OpenWiz's GitHub identity table, and the App's installation on `openwizdev`.

## Approval rules

| Rule | Approver |
| --- | --- |
| Ask before publishing a release, a tag or a package | Jake |
| Ask before spending money or credits beyond the recorded limits | Jake |
| Ask before adding, reading or changing a secret | Jake |
| Ask before deleting user data | Jake |
| Ask before a cut-over | Jake |
| Ask before installing the repository webhook | Jake |
| Ask before adding a dependency the spec does not name | Jake |
| Ask before adding a paid data feed, a paid API or an API key | Jake |
| Ask before adding a sportsbook link, an odds feed or any way to place a bet | Jake |
| Ask before changing DNS or the hosting account | Jake |

Source: the first six rows are OpenWiz's fleet action gates; the rest are this spec's boundaries. Jake, 2026-11-28 (free public data only; insights only, no sportsbook links; [private record](https://github.com/jparker2006/ClosedWiz/issues/3065#issuecomment-7238139123)).

## Standing merge rules

| Pull request | Review | Merged by, and when |
| --- | --- | --- |
| A ticket in an approved plan graph | The reviewer above, on its exact head | The loop, as soon as the reviewer's APPROVE names that exact commit and every required CI check is green on it, it has no conflict with `main`, and the merge queue has checked the base. Then the merge is read back. The APPROVE is the merge decision; the loop performs it |
| Docs-only or evidence-only, outside any ticket | None | The orchestrator, once CI is green |
| Anything that publishes a release | Ordinary review and CI | Only on Jake's ship instruction |

- **How a merge is done:** after `launch-fleet`'s admission check, `gh pr merge <N> --merge --match-head-commit <approved head>`, with a body naming the approval. No `--admin` bypass.
- **Fixing a red `main`:** the orchestrator may file and approve one fix-forward issue whose only job is to make `main` pass again; it is built and reviewed like any ticket.
- **Never retarget a pull request:** close it and open a new one against the other base. Never force-push.

Source: OpenWiz's standing merge rules: Jake, 2026-10-30, 2026-11-01 and 2026-11-05 ([private record](https://github.com/jparker2006/ClosedWiz/issues/1275#issuecomment-6704671951)), applied to this project by Jake, 2026-11-28 ([private record](https://github.com/jparker2006/ClosedWiz/issues/3065#issuecomment-7238139123)).
