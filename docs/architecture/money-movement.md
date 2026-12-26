# Money movement

## Principle

Customers own their funds. There are no arbitrary withdrawal blocks, no recruitment requirement, and no extra payment to release money.

Live deposits and withdrawals stay **gated**. The simulated environment provides labeled equivalents so product flows can be built and tested.

## Separation

- Customer investment funds move only through the brokerage partner, when live movement is approved.
- Subscription payments move through the billing provider, when billing is approved. They do not fund a trading account.
- Simulated deposits and withdrawals change only the paper ledger.

## Simulated movement (in scope for the simulated MVP)

1. Customer requests a simulated deposit.
2. System posts a balanced paper-ledger transaction labeled simulated deposit.
3. Customer sees the updated simulated cash balance, labeled simulated.
4. Customer may request a simulated withdrawal of available simulated cash.
5. System records the request, posts the paper withdrawal, and shows status.

Simulated movement does not call a bank, card network, or broker.

Staff may not post a simulated credit labeled as trading profit. Corrections use an adjustment transaction with reason and audit.

## Live movement (designed, gated)

Intended live path, after approvals:

1. Customer has an approved individual brokerage account.
2. Customer connects a bank if the approved funding design requires it. Plaid is a candidate to evaluate. Brokerage ACH is the candidate deposit and withdrawal rail.
3. Customer requests a deposit. The broker initiates authorized ACH or another approved rail. For Alpaca Broker API, official docs describe ACH funding with Plaid processor tokens and a first-party name match ([ACH Funding](https://docs.alpaca.markets/us/docs/ach-funding)). That is an evaluation fact, not a selected live design.
4. Application displays pending and completed status from broker records.
5. Customer requests a withdrawal of available funds to the approved destination.
6. Broker processes authorized money movement. The company does not take custody in between.
7. Displayed balances update from brokerage records and reconciliation.

Alpaca retail fee schedule, which does not automatically apply to partner accounts, publishes a $25 ACH return fee. Exact partner ACH timing, return handling, and eligibility for this company remain unpublished or unconfirmed.

## Allocation and daily participation

Allocation and daily opt-in authorize use of available funds. They are not a transfer to the company.

- In simulation, authorized amount cannot exceed available simulated cash and disclosed limits.
- In live mode, authorized amount cannot exceed broker buying power or cash rules and disclosed limits.
- Unused authorization expires at the end of the session or on cancel.
- Opt-in does not move funds to a pooled account.
- A tester practice join uses only that customer's own simulated cash. The later practice result posts to that same paper account. There is no company main account.

## Withdrawal rules

- Principal and available proceeds are withdrawable unless a disclosed, lawful hold applies, such as unsettled funds or a broker restriction.
- The company does not impose locked principal, bottom-position traps, or recruitment conditions.
- Withdrawal fees are not charged unless qualified legal review later allows a disclosed fee. Current direction: no withdrawal fees without that review.
- Staff review, if required, is a fraud and compliance control. It is not a discretionary hold for business convenience.
- Status is visible to the customer.

Live withdrawal approval roles and timelines need Chris's approval and legal review before enablement.

## Failure handling

- Duplicate requests use idempotency keys.
- A failed simulated posting leaves balances unchanged.
- A later live transfer failure is shown as failed or returned, never as a silent balance change.
- Reconciliation breaks freeze dependent displays or mark them unverified until resolved.

## Prohibited flows

- Crypto purchase instructions as the deposit path
- Payment to an unnamed wallet or payment page
- Manual "bonus" credits mixed into trading results
- Any flow that requires recruitment or an extra payment to release funds
