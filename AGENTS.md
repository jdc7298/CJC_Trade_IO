# Agent instructions

Grok, ChatGPT, Codex, and any other coding tool working in this repository must follow this file.

This repository is the shared company codebase. Tools must not overwrite each other.

## Before any new work

1. Read this file.
2. Read the repository: current `main`, `docs/README.md`, and the documents that match the task.
3. Read the central backlog at [`docs/planning/backlog.md`](docs/planning/backlog.md) and the progress tracker at [`docs/planning/progress-tracker.md`](docs/planning/progress-tracker.md).
4. Read recent changes: `git log`, open pull requests, and active branches.
5. Confirm the requested work is not already implemented, already documented, or already in flight on another branch.

Do not start from a stale checkout. Fetch `origin/main` before branching.

## Branch and pull request rules

- Use your own feature branch. Do not reuse another tool's branch.
- Never commit or push to `main`.
- Never force-push `main` or another tool's branch.
- Open a pull request against `main`. Do not merge your own pull request unless Chris has asked for that merge.
- Keep one concern per branch. If another tool is already changing the same files, stop and coordinate instead of racing.
- Do not edit another tool's open branch or its unmerged files.

Branch prefixes:

| Tool | Prefix | Example |
|---|---|---|
| Grok | `grok/` | `grok/paper-history-filters` |
| ChatGPT | `chatgpt/` | `chatgpt/staff-audit-export` |
| Codex | `codex/` | `codex/api-idempotency` |
| Cursor cloud agents already using `cursor/` | `cursor/` until that work lands | `cursor/example-69f7` |

New Grok work uses `grok/`. New ChatGPT work uses `chatgpt/`. New Codex work uses `codex/`. Existing `cursor/` branches may finish; do not rewrite them onto a new prefix mid-flight.

The shared development branch `develop` is documented in [`docs/operations/collaboration.md`](docs/operations/collaboration.md). If `develop` exists on the remote, feature branches may start from `develop`. Until that branch exists, branch from current `main`. Promotion from `develop` to `main` is a separate pull request.

## Do not duplicate or silently redesign

- Do not duplicate existing functionality, routes, documents, or packages.
- Update an existing document when it already covers the topic.
- Do not change a major architecture decision without an ADR proposal in `docs/decisions/`. Existing decided ADRs stay in force until Chris accepts a replacement.
- Do not move large parts of the running app to match a planned folder layout unless the current layout is already close and the move is safe.

## Gated work

Live trading, real deposits, real withdrawals, paid services, paid infrastructure, commercial agreements, and production financial deployment stay gated. They require Chris's explicit approval.

The current build is a labeled simulated platform. Simulated balances and synthetic market data must stay labeled. Live order routes must keep refusing.

Do not purchase services, create paid infrastructure, accept real deposits, execute live trades, or deploy production financial services.

## Secrets and environments

- Do not commit secrets, tokens, private keys, or a real `.env`.
- Use `.env.example` for local defaults only.
- Development, staging, and production credentials stay separate. See [`docs/operations/collaboration.md`](docs/operations/collaboration.md) and [`docs/operations/deployment-strategy.md`](docs/operations/deployment-strategy.md).

## Where the rest of the rules live

- Collaboration workflow, branch model, review, CI, migrations, API contract, and GitHub protection settings: [`docs/operations/collaboration.md`](docs/operations/collaboration.md)
- Current versus planned folders: [`docs/architecture/repository-structure.md`](docs/architecture/repository-structure.md)
- Recorded decisions: [`docs/decisions/README.md`](docs/decisions/README.md)
- Local run instructions: [`README.md`](README.md)
