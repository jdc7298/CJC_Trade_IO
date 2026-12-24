# AI engine (planned split)

Status: placeholder. Deterministic intelligence, grounding, and the local AI mock currently live in `apps/api/app/intelligence` and `apps/api/app/providers/ai.py`.

The target layout gives the AI engine its own service folder. Do not move the running modules here until that split is a dedicated, safe change.

AI must not fabricate market data, balances, or performance, and must not override deterministic risk or customer authorization.
