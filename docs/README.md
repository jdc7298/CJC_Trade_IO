# CJC Trade IO documentation

This directory is the architecture and product documentation for the company Chris approved on 2026-12-24. It describes a legitimate, independent financial technology and trading intelligence company. The local simulated application now lives in this repository; these documents remain the design and planning record.

Coding tools must read [`../AGENTS.md`](../AGENTS.md) before changing the repository.

**Live brokerage, customer deposits, withdrawals of real funds, and live order execution stay disabled** until commercial, regulatory, legal, security, and technical requirements are met and Chris gives explicit approval.

## How to read this set

1. Read [../AGENTS.md](../AGENTS.md), then [planning/backlog.md](planning/backlog.md) and [planning/progress-tracker.md](planning/progress-tracker.md).
2. Start product reading with [product/vision.md](product/vision.md) and [product/prd.md](product/prd.md).
3. Read [historical/previous-organization-practice.md](historical/previous-organization-practice.md) so the previous organization's practices are not treated as this company's model.
4. Use [architecture/system-architecture.md](architecture/system-architecture.md) and [decisions/README.md](decisions/README.md) for system shape and recorded decisions.
5. Use [operations/collaboration.md](operations/collaboration.md) for branch, pull request, CI, migration, and credential rules.
6. Use [planning/open-questions.md](planning/open-questions.md) for items that still need Chris's approval.

Decision labels used throughout:

| Label | Meaning |
|---|---|
| **Decided** | Approved direction. Change only with Chris's approval. |
| **Proposed** | Candidate to evaluate. Not selected. Do not purchase or integrate as if final. |
| **Pending official research** | Provider pricing, eligibility, licensing, or API behavior is not yet cited from official sources. Do not invent those facts. |
| **Gated** | Designed for later, but must not be enabled now. |

## Index

### Product

| Document | Purpose |
|---|---|
| [product/vision.md](product/vision.md) | Company intent, what is preserved, what is eliminated |
| [product/prd.md](product/prd.md) | Master product requirements |
| [product/business-model.md](product/business-model.md) | Revenue, fund separation, community rules |

### Architecture

| Document | Purpose |
|---|---|
| [architecture/system-architecture.md](architecture/system-architecture.md) | System context, services, environments, trust boundaries |
| [architecture/repository-structure.md](architecture/repository-structure.md) | Current layout versus the planned modular monorepo |
| [architecture/database-schema.md](architecture/database-schema.md) | Logical schema and ER model |
| [architecture/api-architecture.md](architecture/api-architecture.md) | API style, resources, auth, gating |
| [api/README.md](api/README.md) | Where the design contract and running OpenAPI live |
| [architecture/ai-intelligence-engine.md](architecture/ai-intelligence-engine.md) | Agents, deterministic engines, model boundaries |
| [architecture/financial-infrastructure.md](architecture/financial-infrastructure.md) | Custody model and financial systems to evaluate |
| [architecture/account-lifecycle.md](architecture/account-lifecycle.md) | Customer and brokerage account states |
| [architecture/money-movement.md](architecture/money-movement.md) | Deposits, withdrawals, allocations; live movement gated |
| [architecture/reconciliation.md](architecture/reconciliation.md) | Balance and position reconciliation rules |
| [architecture/strategy-lifecycle.md](architecture/strategy-lifecycle.md) | Research through paper participation and later live gates |
| [architecture/security-architecture.md](architecture/security-architecture.md) | Security controls and access model |
| [architecture/threat-model.md](architecture/threat-model.md) | Threats, including prompt injection and fund-control bypass |

### Decisions

| Document | Purpose |
|---|---|
| [decisions/README.md](decisions/README.md) | ADR index |
| [decisions/0001-non-custodial-brokerage.md](decisions/0001-non-custodial-brokerage.md) | **Decided:** company does not custody customer investment funds |
| [decisions/0002-simulated-first-live-gated.md](decisions/0002-simulated-first-live-gated.md) | **Decided:** paper and simulated first; live stays gated |
| [decisions/0003-deterministic-risk-ai-boundary.md](decisions/0003-deterministic-risk-ai-boundary.md) | **Decided:** AI cannot override risk or authorization |
| [decisions/0004-initial-markets.md](decisions/0004-initial-markets.md) | **Decided:** U.S. stocks and ETFs first |
| [decisions/0005-subscription-revenue.md](decisions/0005-subscription-revenue.md) | **Decided:** subscription and tool revenue; no performance or withdrawal fees without legal review |
| [decisions/0006-provider-independent-interfaces.md](decisions/0006-provider-independent-interfaces.md) | **Decided:** brokerage, market data, and AI behind provider-independent interfaces |
| [decisions/0007-proposed-application-stack.md](decisions/0007-proposed-application-stack.md) | **Proposed:** application and data stack |
| [decisions/0008-proposed-brokerage-evaluation.md](decisions/0008-proposed-brokerage-evaluation.md) | **Proposed:** brokerage providers to evaluate |
| [decisions/0009-proposed-ledger-and-data-stores.md](decisions/0009-proposed-ledger-and-data-stores.md) | **Proposed:** ledger and application data stores |
| [decisions/0010-proposed-cloud-identity-billing.md](decisions/0010-proposed-cloud-identity-billing.md) | **Proposed:** cloud, identity, AML, billing, bank connectivity |
| [decisions/0011-shared-repository-collaboration.md](decisions/0011-shared-repository-collaboration.md) | **Decided:** Grok, ChatGPT, and Codex share this repository through feature branches and pull requests |
| [decisions/0012-hosted-tester-api.md](decisions/0012-hosted-tester-api.md) | **Proposed:** host the simulated tester API in the Next.js app |

### Providers

| Document | Purpose |
|---|---|
| [providers/brokerage-comparison.md](providers/brokerage-comparison.md) | Brokerage evaluation cited from official research dated 2026-12-24; no provider selected |
| [providers/market-data-comparison.md](providers/market-data-comparison.md) | Market-data evaluation cited from official research dated 2026-12-24; no vendor selected |
| [providers/financial-infrastructure-comparison.md](providers/financial-infrastructure-comparison.md) | Bank, billing, identity, AML, ledger, accounting; cited from official research dated 2026-12-24; no vendor selected |

### Compliance, risk, operations, planning

| Document | Purpose |
|---|---|
| [historical/previous-organization-practice.md](historical/previous-organization-practice.md) | Historical practice of the previous organization, not this company's model |
| [compliance/regulatory-dependency-register.md](compliance/regulatory-dependency-register.md) | Regulatory dependencies and gates |
| [compliance/risk-register.md](compliance/risk-register.md) | Product, financial, security, and operational risks |
| [operations/cost-estimates.md](operations/cost-estimates.md) | Infrastructure costs; unknown unless a cited published price exists |
| [operations/testing-strategy.md](operations/testing-strategy.md) | Test layers and financial-safety tests |
| [operations/deployment-strategy.md](operations/deployment-strategy.md) | Environments and release gates |
| [operations/collaboration.md](operations/collaboration.md) | Shared branch model, review, CI, migrations, credentials, and GitHub protection settings |
| [planning/roadmap.md](planning/roadmap.md) | Approved development phases |
| [planning/backlog.md](planning/backlog.md) | Prioritized backlog |
| [planning/mvp-acceptance-criteria.md](planning/mvp-acceptance-criteria.md) | Acceptance criteria for the foundational MVP |
| [planning/progress-tracker.md](planning/progress-tracker.md) | Documentation and phase progress |
| [planning/mobile-next.md](planning/mobile-next.md) | Expo mobile foundation deferred to the next increment |
| [planning/assumptions.md](planning/assumptions.md) | Working assumptions |
| [planning/open-questions.md](planning/open-questions.md) | Unresolved decisions and items that need Chris's approval |

## Source of direction

Approved direction: company working foundation dated 2026-12-24. Historical source review of the previous organization is labeled in [historical/previous-organization-practice.md](historical/previous-organization-practice.md).

Provider research dated 2026-12-24 is cited in the provider documents. Recommendations in those documents are evaluation order, not a purchase. Prices marked unpublished in that research stay unknown.

## Out of scope unless a later approved increment says otherwise

- Purchase of services or paid infrastructure
- Commercial agreements
- Live trading, real deposits, or production financial services
- Changing repository visibility
- Direct commits to `main`
