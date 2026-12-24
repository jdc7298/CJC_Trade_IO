# Shared repository collaboration

Grok, ChatGPT, and Codex develop in this one GitHub repository. This document is the collaboration workflow. Product behavior is unchanged by this document.

Repository: https://github.com/jdc7298/CJC_Trade_IO

Every tool must also follow [`../../AGENTS.md`](../../AGENTS.md).

## Current GitHub state

Checked 2026-12-24, after the merge of pull request #10:

- Repository: https://github.com/jdc7298/CJC_Trade_IO
- Owner: GitHub user `jdc7298`. This is not a GitHub organization repository.
- Visibility: **public** (`private: false`). Chris asked for a company-owned private repository. Visibility was not changed in this workflow. Making the repository private, and moving it to a company organization if that is still required, needs Chris.
- Default branch: `main` at `2096f85` (merge of pull request #10, mobile tester layout)
- `main` protection: **not enabled**. GitHub reports `protected: false`. Rechecked 2026-12-24: branch-protection reads and writes, and ruleset writes, returned HTTP 403 (`Resource not accessible by integration`). Ruleset listing returned HTTP 200 with an empty list. Do not treat `main` as protected.
- CI exists and currently runs `api-tests` and `web-lint` on pull requests and on pushes to `main`. After `develop` exists, CI also runs on pushes to `develop`.
- Shared `develop` branch: created from current `main` after this refresh lands, unless it already exists on the remote.
- Feature-branch prefixes `grok/`, `chatgpt/`, and `codex/` are reserved. Empty unused branches are not created in advance. Each tool creates its own branch when it starts work.

Until Chris turns protection on, the rules in this document are still mandatory. They are process rules, not GitHub enforcement.

## Requested collaboration items

These items were requested for the shared repository. Existing documents already cover most of them. This table is the map. Do not recreate a second copy of a document that already exists.

| Requested item | Where it lives | Current state |
|---|---|---|
| Repository organization and modular monorepo | [`../architecture/repository-structure.md`](../architecture/repository-structure.md) | Documented. Placeholders remain where code is not split yet. No large code move. |
| Protected `main` | This document, settings below | Not applied. Admin must enable the listed settings. |
| Shared development branch | This document | `develop` is created from `main` after this refresh lands. |
| Separate feature branches for Grok and Codex | [`../../AGENTS.md`](../../AGENTS.md) | Prefixes `grok/` and `codex/` are reserved. ChatGPT uses `chatgpt/`. |
| Pull request and review requirements | This document and [`.github/pull_request_template.md`](../../.github/pull_request_template.md) | Process rules. GitHub does not yet enforce them. |
| Automated testing and CI/CD | [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), [`testing-strategy.md`](testing-strategy.md), [`deployment-strategy.md`](deployment-strategy.md) | CI runs `api-tests` and `web-lint`. Nothing is deployed. |
| Shared `AGENTS.md` | [`../../AGENTS.md`](../../AGENTS.md) | Present. Every tool must read it before new work. |
| ADRs | [`../decisions/README.md`](../decisions/README.md) | 0001–0006 and 0011 decided. 0007–0010 proposed. |
| Centralized implementation backlog | [`../planning/backlog.md`](../planning/backlog.md) | Present. |
| Development progress docs | [`../planning/progress-tracker.md`](../planning/progress-tracker.md) | Present. |
| Database migration standards | This document and [`../../db/migrations/README.md`](../../db/migrations/README.md) | Standards documented. Versioned migrations still planned. |
| API contracts | [`../api/README.md`](../api/README.md) and [`../architecture/api-architecture.md`](../architecture/api-architecture.md) | Design contract plus local FastAPI OpenAPI. Hosted tester routes live under Next.js `/backend`. |
| Security and credential management | This document and [`../architecture/security-architecture.md`](../architecture/security-architecture.md) | Documented. Secret scanning and push protection are enabled. |
| Separate development, staging, and production | This document and [`deployment-strategy.md`](deployment-strategy.md) | Documented. Only local development exists. |
| Review before new work | [`../../AGENTS.md`](../../AGENTS.md) | Mandatory for every tool. |

## Branch model

| Branch | Role |
|---|---|
| `main` | Default branch. Always the reviewed simulated build. No direct commits. |
| `develop` | Shared development branch for parallel tool work. Create it from current `main` if it does not already exist. Until `develop` exists on the remote, feature branches start from `main`. |
| `grok/<topic>` | Grok feature branches |
| `chatgpt/<topic>` | ChatGPT feature branches |
| `codex/<topic>` | Codex feature branches |
| `cursor/<topic>` | Existing Cursor cloud-agent branches. Finish in-flight work; new Grok work uses `grok/`. |

Rules:

1. Fetch the latest base branch before creating a feature branch.
2. One tool, one feature branch, one pull request.
3. Do not commit to `main`.
4. Do not push to another tool's branch.
5. Rebase or merge the latest base into the feature branch before asking for review if the base moved.
6. After `develop` exists, feature pull requests may target `develop`. Promotion from `develop` to `main` is a separate pull request. Until then, feature pull requests target `main`.
7. Grok uses `grok/<topic>`. ChatGPT uses `chatgpt/<topic>`. Codex uses `codex/<topic>`. Do not share one feature branch across tools.

The default branch stays `main`. Creating `develop` does not change that.

## Pull request and review requirements

Every change lands through a pull request.

A pull request must:

- Name the tool and the branch prefix
- Say what changed and what did not change
- Link the backlog item or say why the work is not on the backlog
- List tests run
- Call out schema, API, security, or gate changes
- Confirm live trading, real deposits, and paid services stayed gated
- Avoid mixing unrelated product work

Review:

- At least one approving review before merge, once branch protection can require it
- The authoring tool does not approve its own pull request
- Do not merge while required checks are failing or still running
- Do not merge a pull request that changes a decided ADR without Chris's approval
- Resolve review conversations before merge

Chris remains the owner of merges that enable gated financial behavior.

## CI expectations

GitHub Actions workflow: [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)

CI runs on every pull request and on pushes to `main`. After `develop` exists, CI also runs on pushes to `develop`. There is no deployment workflow. Staging and production stay undeployed until Chris approves a host.

Current required checks, once protection is enabled:

| Check name | What it runs |
|---|---|
| `api-tests` | FastAPI pytest against PostgreSQL 16, with `LIVE_TRADING_ENABLED=false` |
| `web-lint` | Next.js lint and `tsc --noEmit` |

A pull request is not ready while either check is missing, pending, or failing.

Later checks may be added for migrations, contract tests, or mobile. Add them to CI in the same change that introduces the new app or migration tool, then add the new check name to branch protection.

Local equivalent: `./scripts/run-tests.sh` plus web lint and typecheck.

## Database migration standards

Current implementation creates tables with SQLAlchemy `create_all` in `apps/api/app/db.py`. That is acceptable only for the local simulated foundation.

Going forward:

- Schema changes update [`../architecture/database-schema.md`](../architecture/database-schema.md) in the same pull request.
- New environments must apply versioned migrations. The planned location is `db/migrations/`.
- Each migration has a forward step and a documented rollback or a stated reason rollback is unsafe.
- Migrations run on empty and seeded databases in CI once the migration tool exists.
- Do not use binary floating point for cash.
- Simulated and live records stay separate.
- Do not edit an already-applied migration. Add a new one.
- Seed data stays labeled mock or simulated. No production customer data.

Until versioned migrations land, a schema change must still be reviewable from the model diff and the schema document.

## API contract location

| Artifact | Location |
|---|---|
| Design contract | [`../architecture/api-architecture.md`](../architecture/api-architecture.md) |
| Running contract | FastAPI OpenAPI from the local API: `/openapi.json` and `/docs` |
| Planned extracted contract | `docs/api/` when the surface is large enough to keep a separate OpenAPI file |

Rules:

- Application clients use company resources, not a vendor payload as the public contract.
- Breaking changes need a versioned path or a documented deprecation window.
- Live brokerage, transfer, and order routes stay gated and must refuse while flags are off.
- If implementation and the design document disagree, update the document in the same pull request or file an ADR proposal.

## Security and credential rules

- No secrets in git, pull request text, screenshots, chat logs, or fixtures.
- `.env` is gitignored. `.env.example` holds local development defaults only.
- Local seed passwords in the README are development-only and must not be reused in staging or production.
- `JWT_SECRET` in development and CI is a non-production value. Production must refuse the default secret.
- Live brokerage credentials, if later issued, exist only in the approved environment and stay unused while flags are off.
- Paid vendor keys are not added to this repository without Chris's approval.
- GitHub secret scanning and push protection are already enabled on the repository. Do not disable them.
- Tools must not print tokens in logs or handoff notes.

See also [`../architecture/security-architecture.md`](../architecture/security-architecture.md).

## Environments

| Environment | Purpose | Data | Live flags | Who may deploy |
|---|---|---|---|---|
| Local / development | Tool and CI work | Mock or synthetic labeled data | Off | Any tool, locally |
| Staging | Release candidate of the simulated build | Simulated | Off | Only after Chris approves a staging host |
| Production | Later customer service | Simulated until live gates open | Off until Chris and required reviews approve | Only with Chris's explicit approval |

Development, staging, and production use separate databases, secrets, and hostnames. No tool deploys staging or production as part of ordinary feature work.

Details: [`deployment-strategy.md`](deployment-strategy.md).

## Settings Chris must turn on

The setup token could not change repository administration. Rechecked 2026-12-24 after pull request #10: classic protection writes and ruleset writes still return HTTP 403 (`Resource not accessible by integration`). GitHub still reports `main` as `protected: false`. Chris, signed in as a repository admin, should apply these settings. Do not treat `main` as protected until GitHub shows the rule as active.

### Classic branch protection

1. Open https://github.com/jdc7298/CJC_Trade_IO/settings/branches
2. Add a branch protection rule for `main`
3. Enable **Require a pull request before merging**
4. Enable **Require approvals** and set **1**
5. Enable **Dismiss stale pull request approvals when new commits are pushed**
6. Enable **Require status checks to pass before merging**
7. Enable **Require branches to be up to date before merging**
8. Add required checks **`api-tests`** and **`web-lint`**. Those names appear after CI has run at least once.
9. Enable **Require conversation resolution before merging**
10. Enable **Do not allow bypassing the above settings**
11. Leave **Allow force pushes** off
12. Leave **Allow deletions** off
13. Save the rule
14. Confirm https://github.com/jdc7298/CJC_Trade_IO/branches shows `main` as protected

After `develop` exists: add a second rule for `develop` with the same pull-request and CI requirements.

### Ruleset alternative

If the repository uses rulesets instead of classic protection:

1. Open https://github.com/jdc7298/CJC_Trade_IO/settings/rules
2. Create a branch ruleset named `protect-main`
3. Enforcement: **Active**
4. Target: include `main`
5. Enable **Restrict deletions**
6. Enable **Block force pushes**
7. Enable **Require a pull request before merging**, with 1 approval, dismiss stale reviews, and require conversation resolution
8. Enable **Require status checks to pass**, require branches to be up to date, and add `api-tests` and `web-lint`
9. Do not add a bypass actor for ordinary coding tools
10. Save and confirm the ruleset is Active

### Other repository settings that help this workflow

These are optional and were not changed by this setup:

- Settings → General → Pull Requests: consider enabling **Automatically delete head branches** after merge
- Keep secret scanning and push protection enabled
- Do not change repository visibility as part of this workflow
- If Chris still wants a company-owned private repository: make this repository private, and transfer it to a company organization if a user-owned repository is not enough. Those steps were not taken here.

## What this workflow does not authorize

- Direct pushes to `main`
- Changing product features under the cover of process docs
- Live trading, real deposits, paid services, or deployment
- Editing another tool's in-flight branch
- Reversing decided ADRs 0001 through 0010
