# Regulatory dependency register

This register lists dependencies and gates. It is not legal advice and not a determination that any registration is or is not required.

Qualified legal and compliance review is required before live brokerage, deposits, execution, advisory, automation, managed services, performance fees, or a paid referral program.

## Current posture

- Education, documentation, and simulated trading can be designed and later built with mock data.
- Live brokerage, deposits, and execution stay gated.
- Regulated advisory, live automated trading, and managed services stay disabled until legal and regulatory requirements exist.
- The company does not claim a trading license on the basis of company formation, a marketing page, or a vendor relationship.

## Register

| ID | Dependency | Why it matters | Needed before | Status |
|---|---|---|---|---|
| R1 | Legal entity, ownership, and jurisdictions served | Determines which rules and vendors apply | Any commercial launch | Unresolved; needs Chris |
| R2 | Counsel classification of each trading mode | Education, tools, recommendations, brokerage, advice, and automation can differ | Modes 2–6 live | Not started |
| R3 | Broker-dealer / brokerage partner agreement | Individual customer accounts and custody | Live accounts | Gated; brokerage research cited; no partner selected |
| R4 | Broker startup eligibility and capital | May block or delay partnership | Vendor selection | Brokerage research cited; current Alpaca eligibility for this startup and unpublished clearing deposits still need confirmation |
| R5 | KYC program | Identity verification for live accounts | Live onboarding | Research cited; prefer broker KYC when included; Persona not selected |
| R6 | AML / sanctions responsibilities | Who monitors customer activity | Live onboarding and funding | Research cited; prefer broker compliance when it covers introduced accounts; Alloy not selected |
| R7 | Customer identification and privacy notices | Lawful collection and use of personal data | Production customer data | Needs legal review |
| R8 | Books, statements, confirms, tax documents | Customers need independent records | Live accounts | Broker-generated documents cited for Alpaca, DriveWealth, Apex Direct, and Tradier Advisor API; partner delivery still required |
| R9 | Market data licenses and display rights | Customer charts and quotes | Customer market data display | Market-data research cited; commercial display license not selected; personal plans do not cover customer display |
| R10 | Advice versus information | AI assistant and strategy content may be regulated if personalized advice | Modes 3 and 6 | Needs legal review |
| R11 | Discretion and automation | Daily participation and later automation may be discretionary or advisory | Modes 4 live and 5 | Needs legal review |
| R12 | Options permissions and disclosures | Options analytics and later options trading | Options phase | Later; brokerage research cited options support for several providers; options remain out of the first simulated MVP |
| R13 | Marketing and performance advertising | No promised profits; performance presentation rules | Any public performance | Needs legal review |
| R14 | Fee legality | Performance, withdrawal, transaction compensation | Any such fee | Forbidden without legal review |
| R15 | Referral program | Pay cannot come from deposits or results without approval | Any paid referral | Not in current product |
| R16 | Money transmission | Company must not become an unlicensed money transmitter by holding funds | Funding design | Avoided by non-custodial model; confirm with counsel |
| R17 | State and federal registrations for managed services | Mode 6 | Managed services | Gated |
| R18 | Record retention | Audit, tax, broker, and privacy retention | Production | Needs legal review |
| R19 | Incident and breach notice | Customer and regulator notice duties | Production | Needs legal review |
| R20 | App store and payments rules | Mobile distribution and subscriptions | Mobile commercial release | Later |
| R21 | Insurance and vendor diligence | Operational resilience | Commercial launch | Not started |
| R22 | Chris approval for purchases, agreements, live services | Explicit company control | Any such action | Required |

## Feature flags tied to this register

`live_brokerage`, `live_deposits`, `live_withdrawals`, `live_execution`, and `live_automation` remain false until the matching rows are satisfied and Chris approves.

## Historical note

The previous organization's materials treated company registration, MSB registration, or similar filings as if they were trading authorization. That practice is not used here. See [../historical/previous-organization-practice.md](../historical/previous-organization-practice.md).
