# TaskFence Ai

> Give Ai power, without giving it free rein.

TaskFence Ai is a privacy-preserving control layer that keeps Ai agents inside the task they were given. It turns human intent into narrowly scoped, time-bound, auditable, and revocable authority, with per-action limits, cumulative limits, counterparty restrictions, delegation attenuation, and cascade revocation.

TaskFence Ai is being built for the OpenAI Build Week Developer Tools track as a Codex security plugin and enforcement service. Its foundational authority model is rooted in the DIDz ecosystem, AgenticDID, and `scoped-grant v2` on Midnight Network.

## Project identity

- **Product:** TaskFence Ai
- **Protocol:** TaskFence Protocol
- **Abbreviation:** TFA
- **Domain:** [TaskFence.me](https://taskfence.me)
- **Private development repository:** `bytewizard42i/TaskFence_Ai`
- **Canonical local repository:** `/home/js/DIDzMonolith/taskFence_Ai`
- **Tagline:** Give Ai power, without giving it free rein.

## Core promise

A user should be able to say:

> Let this agent book one hotel in Boston, for no more than $350 total, before 6:00 PM, without touching my email or delegating broader power.

TaskFence should compile that intent into a machine-enforceable grant, intercept relevant agent actions, explain approval or denial in plain language, account for cumulative use, and revoke the authority immediately when the task is complete or cancelled.

## Foundation and hackathon boundary

TaskFence Ai is a new product being built during the hackathon. It builds upon pre-existing, John-owned DIDzM components:

- `midnight-modules/scoped-grant v2`, the underlying bounded delegation contract.
- `AgenticDID`, the identity and proof-of-authority foundation for autonomous agents.
- The AgenticDID proof-of-authority demo, which exercises an earlier compiled scoped-grant interface.

The new TaskFence work will include the Codex plugin, hook integration, policy compiler, enforcement broker, user experience, audit trail, tests, deployment, and submission materials. We will keep prior work and hackathon-period work visibly separated in documentation and Git history.

## Current status

The repository is in private pre-release planning and technical-validation status. The first review packet for SuperGrok is in [`docs/SUPERGROK_TECHNICAL_PACKET.md`](docs/SUPERGROK_TECHNICAL_PACKET.md).

## License

Copyright 2026 John and EnterpriseZK Labs.

Licensed under the [Apache License 2.0](LICENSE). The repository is private while the initial product is written and is intended for release soon.
