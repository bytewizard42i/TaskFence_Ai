# TaskFence Ai Project Decisions

This file records decisions that should remain stable while TaskFence Ai is
designed and built. Current implementation status and documentation navigation
live in [`docs/README.md`](README.md); `MASTER_PLAN.md` preserves the detailed
build sequence and historical gates.

## Current implementation boundary

- Buy an Item uses the public RealDeal OpenAI Agents SDK and Stripe sandbox
  path. Book a Flight, Transfer Money, and Buy a Stock remain scripted provider
  previews.
- The OpenAI agent receives one proposal-only tool. The broker, not the model,
  holds provider access and executes approved actions.
- The browser projects the broker's completed event list after the run; the
  cinematic timeline is explanatory presentation, not live execution evidence.
- The signed receipt currently covers the allowed purchase and consumed
  authority. The controlled denial remains separate policy and provider-boundary
  evidence.
- The default Ed25519 signing key is process-local, not a durable external trust
  anchor.
- Direct-child attenuation is implemented and tested. Arbitrary-depth
  delegation and cascade revocation are not implemented.
- The public route is active only behind the reviewed Turnstile, origin,
  throttling, daily-budget, and circuit-breaker controls.
- The local stdio MCP server is experimental and exposes only a fixed-time Fence
  preview and evaluation-only decision tool. It is not the public provider path.

## Identity

- Product name: **TaskFence Ai**
- Protocol name: **TaskFence Protocol**
- Abbreviation: **TFA**
- Domain: **TaskFence.me**, owned by John
- Positioning: **User Controlled Agentic Autonomy**
- Tagline: **Help, Always Within Bounds**
- Supporting line: **Give Ai power, without giving it free rein.**

## Repository and storage

- Canonical native WSL path: `/home/js/DIDzMonolith/taskFence_Ai`
- Canonical private remote: `git@github.com:bytewizard42i/TaskFence_Ai.git`
- GitHub URL: `https://github.com/bytewizard42i/TaskFence_Ai`
- Default branch: `main`
- The project is an independent nested Git repository inside the canonical DIDzMonolith directory.
- No duplicate Windows-side project repository should be created.
- The repository remains private during initial development.

## Ecosystem terminology

`DIDzM` means either `DIDzMonolith` or the broader `DIDz` ecosystem, depending on context. TaskFence Ai is informed by DIDzM and remains integration-ready, but the standalone iteration must run without Midnight, HelixCTW, AgenticDID, or another DIDzM service. AgenticDID and `midnight-modules/scoped-grant` are optional future proof and authority providers, not hackathon runtime dependencies.

## License and release intent

- License: Apache License 2.0
- Current state: private development
- Release intent: write the product now and release it soon
- Before public release, audit the provenance and license compatibility of every copied or vendored component.

## Product boundary

TaskFence Ai should be understandable without requiring users to understand DIDs, zero-knowledge proofs, or blockchain terminology. The product promise is simple: keep every Ai agent inside the task the user gave it.

The advanced cryptographic foundation should strengthen the promise without making the first-run experience harder.

## Broker enforcement decision

The original architecture review identified `PreToolUse`, `PermissionRequest`,
and `PostToolUse` lifecycle hooks as possible defense-in-depth integration
points. Hosted tools and some specialized paths may not pass through the local
hook path. Therefore:

1. Future hooks may provide early interception, user feedback, and defense in
   depth. No Codex hook integration is currently claimed.
2. The authoritative TaskFence decision must also be enforced at the capability or tool-execution boundary, such as a TaskFence MCP broker or controlled tool proxy.
3. The standalone local grant provider is authoritative in v1. Optional Midnight proofs and DID-rooted grants may attest authority later, while local enforcement must fail closed when any required decision cannot be verified.
4. Any supported hook integration remains defense in depth. Hosted and
   specialized tool paths can bypass local hook paths, so hooks never replace
   the broker.
5. Enforcement covers both the requested action and the result returned to the agent. A provider response must pass the Fence's output-disclosure policy before it is served.
6. Audit records store normalized hashes, decisions, reasons, counters, and proof references. They do not store raw prompts, secrets, credentials, or unrestricted provider results by default.

## DIDzM safeguards adopted for the standalone protocol

- Identity, credentials, authority, lifecycle status, and resource identity remain separate concepts.
- Human intent compiles into the smallest scoped, capped, expiring, revocable Fence.
- A direct child Fence can only attenuate every authority dimension, never
  broaden it. This comparison rule is implemented and tested; child issuance
  is not part of the public shopping flow.
- Parent-to-descendant cascade revocation remains a protocol requirement for a
  future lineage store. The current implementation must not claim it.
- Every action is bound to a purpose, agent, tool, resource, counterparty, context nonce, expiry, and policy version as applicable.
- Replayed or duplicated action requests cannot execute twice.
- Fence state uses explicit lifecycle statuses: draft, active, suspended, revoked, expired, and exhausted.
- Receipt schemas support signed, hash-linked evidence. The public shopping
  flow currently emits one minimal signed allowed-action receipt, while denial
  proof and reconstructible ledger events remain separate evidence.
- Product and submission claims use explicit evidence labels: `REAL`, `SIMULATED`, `STUB`, `PLANNED`, or `EXPERIMENTAL`.

## Hackathon evidence rule

Pre-existing DIDzM work must remain distinguishable from new TaskFence Ai work. New implementation decisions, Codex collaboration, commits, tests, demo captures, and session IDs should be recorded from the beginning of this repository.
