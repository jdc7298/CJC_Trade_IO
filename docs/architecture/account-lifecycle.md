# Account lifecycle

## Purpose

Describe how a customer account moves from signup to closure, including the simulated path used while live brokerage is gated.

## Customer application account

```text
visitor
  -> registered
  -> email verified
  -> MFA enrolled (required before sensitive actions)
  -> profile complete
  -> consents accepted
  -> active
  -> restricted (risk, compliance, or customer request)
  -> closed
```

Registration does not require an invitation code. An invite may exist as a community feature and must not change account rights.

Staff accounts follow a separate provisioning path with role grants and MFA. Staff accounts are not customer brokerage accounts.

## Simulated trading account

Available while live brokerage is gated, and later as a clearly labeled paper mode:

```text
none
  -> paper account opened (labeled simulated)
  -> simulated funding recorded
  -> active paper trading
  -> paper withdrawals recorded
  -> paper account closed or reset
```

Paper account opening does not create a brokerage account and does not imply KYC completion for live trading.

## Live brokerage account (gated)

Designed lifecycle, not enabled:

```text
application account active
  -> identity verification started
  -> identity verification approved or rejected
  -> brokerage account application submitted
  -> brokerage account approved, restricted, or rejected
  -> bank connected if required
  -> funding enabled
  -> trading permissions as approved
  -> statements and tax documents available from the broker
  -> account restricted or closed under broker and legal rules
```

Exact KYC fields, approval times, and rejection handling depend on the selected broker and identity vendor. Alpaca account-opening docs describe a Trading/Investing App setup in which Alpaca approves accounts and runs KYC ([Customer Account Opening](https://docs.alpaca.markets/us/docs/account-opening)). Current Alpaca use-case docs emphasize broker-dealer and RIA models and say to contact sales for other cases. Eligibility for this company is not confirmed.

The company stores status and provider references. The broker remains the account authority for live custody.

## Identity and AML

Identity is expected to be brokerage KYC or Persona. AML is expected to be brokerage compliance or Alloy. Official research dated 2026-12-24 cites broker KYC models for Alpaca, DriveWealth, and Apex. Persona and Alloy wait unless the selected brokerage model or legal review requires company-run checks. Which party performs which check for this company still needs a selected broker and legal review.

Until live onboarding is approved, the product must not collect a production KYC packet for the purpose of opening live accounts.

## Permissions by state

| State | Education | Paper trading | Live funding | Live orders |
|---|---|---|---|---|
| Registered, consents incomplete | Limited | No | No | No |
| Active, paper only | Yes | Yes | No | No |
| Brokerage approved, live flags off | Yes | Yes | No | No |
| Live flags on, after approval | Yes | Yes | Yes | Yes, within authorization |

Live flags stay off until Chris's approval and the regulatory gates in [../compliance/regulatory-dependency-register.md](../compliance/regulatory-dependency-register.md).

## Closure and retention

Closure stops new participation and new orders. Records required for audit, tax, or broker rules are retained according to a retention policy that still needs legal review. Simulated closure deletes or archives paper activity according to the same privacy design, with audit of the closure itself.

## Customer-visible status

The customer can see account state, paper or live labeling, verification state when live onboarding exists, and any restriction with a reason that does not leak staff-only investigation detail.
