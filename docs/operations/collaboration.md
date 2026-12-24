# Shared repository collaboration

Grok, ChatGPT, and Codex develop in this one GitHub repository. This document is the collaboration workflow. Product behavior is unchanged by this document.

Repository: https://github.com/jdc7298/CJC_Trade_IO

Every tool must also follow [`../../AGENTS.md`](../../AGENTS.md).

## Current GitHub state

Checked 2026-12-24:

- Visibility: **public**. Do not change visibility unless Chris asks.
- Default branch: `main`
- `main` protection: **not enabled**. The automation token used for this setup received HTTP 403 on branch-protection and ruleset writes (`Resource not accessible by integration`). `main` is currently unprotected.
- CI exists and currently runs `api-tests` and `web-lint` on pull requests and on pushes to `main`.

Until Chris turns protection on, the rules in this document are still mandatory. They are process rules, not GitHub enforcement.

## Branch model

| Branch | Role |
|---|---|
| `main` | Default branch. Always the reviewed simulated build. No direct commits. |
| `develop` | Shared development branch, useful once several tools are integrating in parallel. Create it from current `main` after this workflow lands. Until `develop` exists, feature branches start from `main`. |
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

`develop` is not created by this documentation change, so the running default branch stays `main`.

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

The setup token could not change repository administration. Chris, signed in as a repository admin, should apply these settings. Do not treat `main` as protected until GitHub shows the rule as active.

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

Optional after `develop` exists: add a second rule for `develop` with the same pull-request and CI requirements.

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

## What this workflow does not authorize

- Direct pushes to `main`
- Changing product features under the cover of process docs
- Live trading, real deposits, paid services, or deployment
- Editing another tool's in-flight branch
- Reversing decided ADRs 0001 through 0010
