# TaskFence Demo

This directory will hold the scripted, deterministic presentation flow and judge-facing fixtures.

The guaranteed path is `demoLand`: artificial data, no wallet, no payment account, no live money, and no permanent external effect. `realDeal` integrations are added through the same provider contracts and must remain visibly labeled.

The first scenario is bounded grocery shopping:

- exact scope: `pay:grocery:purchase`
- approved counterparty: `merchant:taskfence-grocery`
- per-action cap: USD 25.00
- cumulative cap: USD 75.00
- timeout: 30 minutes
- action limit: 5

The core evaluator tests prove that scope, spend, time, counterparty, lifecycle, critical constraints, and human approval fail closed before the broker is allowed to execute a provider action.
