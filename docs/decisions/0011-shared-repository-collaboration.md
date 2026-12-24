# ADR 0011: Shared repository collaboration for Grok, ChatGPT, and Codex

- Status: Decided
- Date: 2026-12-24

## Context

Chris wants Grok, ChatGPT, and Codex to develop in one company GitHub repository without overwriting each other. The repository already uses pull requests for feature work, but `main` is not protected, tools do not yet have reserved branch prefixes, and there is no root agent instruction file.

This decision is about how tools share the repository. It does not change product behavior, custody, live-trading gates, or the proposed vendor evaluations in ADRs 0007 through 0010.

## Decision

- One shared repository: `jdc7298/CJC_Trade_IO`.
- Every tool reads `AGENTS.md`, `docs/`, the backlog, and recent changes before new work.
- Every tool uses its own feature branch, never commits to `main`, and opens a pull request.
- Branch prefixes: `grok/`, `chatgpt/`, and `codex/`. In-flight `cursor/` branches may finish.
- `main` is the default branch and should be protected with required pull requests and passing CI (`api-tests`, `web-lint`).
- A shared `develop` branch may be used once parallel integration needs it. Until it exists, feature branches start from `main`.
- Tools do not duplicate existing functionality.
- A major architecture change needs an ADR proposal. Decided ADRs stay in force until Chris accepts a replacement.
- Live trading, real deposits, and paid services stay gated.

The operating rules are in [`../../AGENTS.md`](../../AGENTS.md) and [`../operations/collaboration.md`](../operations/collaboration.md).

## Consequences

- Parallel tool work is isolated by branch and reviewed through pull requests.
- GitHub enforcement of `main` protection still has to be turned on by a repository admin. Until then, the rule is mandatory process, not a GitHub lock.
- This ADR does not authorize a product rewrite, a large folder move, a visibility change, or a deployment.
