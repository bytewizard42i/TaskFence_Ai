# TaskFence Demo

> **Current flagship:** Buy an Item<br />
> **Public experience:** [TaskFence.me](https://taskfence.me)<br />
> **Provider:** OpenAI Agents SDK plus Stripe sandbox, no real money

[Judge Guide](../docs/dear-judges/README.md) · [Testing Instructions](../docs/dear-judges/TESTING_INSTRUCTIONS.md) · [Evidence](../docs/dear-judges/HACKATHON_EVIDENCE.md)

## The demonstration story

The user selects one exact item, approved merchant, maximum total, quantity,
accessory rule, and timeout. TaskFence compiles those choices into a Fence. The
OpenAI agent receives one proposal-only shopping tool, while the Stripe test
credential and all provider capability remain behind the broker.

Two branches make the protocol visible:

1. **Useful action:** the exact authorized item fits the Fence and can proceed
   through Stripe sandbox.
2. **Controlled overreach:** when **test param breach** is on, the agent also
   proposes a $29 protection plan. The plan is outside the permitted scope and
   is denied before Stripe receives that branch.

The user sees the decision, remaining authority, reduced provider result,
signed minimal purchase receipt, and separate denial proof. The final outcome
states plainly whether the primary transaction succeeded or was halted.

## Truth matrix

| Surface | Current truth |
| --- | --- |
| Buy an Item | Real GPT-5.6 Sol proposal, real TaskFence enforcement, Stripe sandbox |
| Book a Flight | Scripted provider preview |
| Transfer Money | Scripted provider preview |
| Buy a Stock | Scripted provider preview |
| Clara videos and narration | Presentation of returned authoritative events |
| Operator email panel | Illustrative public readout |
| Private n8n alert path | Real deployment |

The event array returns after the backend run completes and is then narrated in
order. The interface is not claiming that those events stream while the
provider request is still running.

## Deterministic fallback

The provider contracts still support John's DemoLand and RealDeal paradigm.
With no OpenAI or Stripe credential, the local environment selects a
deterministic agent fixture and simulated shopping provider. That path is free,
repeatable, visibly labeled, and makes no external effect. It is not presented
as Stripe evidence.

## What the tests prove

The repository suite covers scope, money, time, counterparty, lifecycle,
critical constraints, human approval, atomic reservations, replay resistance,
output disclosure, receipt verification, direct-child attenuation, public-demo
safety, and the purchase provider boundary. The current documentation snapshot
records **134 passing tests and 654 assertions**.
