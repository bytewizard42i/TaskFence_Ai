# TaskFence Ai Project Decisions

This file records decisions that should remain stable while TaskFence Ai is designed and built. The active implementation sequence and status live in `MASTER_PLAN.md`.

## Identity

- Product name: **TaskFence Ai**
- Protocol name: **TaskFence Protocol**
- Abbreviation: **TFA**
- Domain: **TaskFence.me**, owned by John
- Tagline: **Give Ai power, without giving it free rein.**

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

## Preliminary enforcement direction

Current Codex documentation confirms `PreToolUse`, `PermissionRequest`, and `PostToolUse` lifecycle hooks. It also warns that hosted tools and some specialized paths may not pass through the local hook path. Therefore:

1. Hooks should provide early interception, user feedback, and defense in depth.
2. The authoritative TaskFence decision must also be enforced at the capability or tool-execution boundary, such as a TaskFence MCP broker or controlled tool proxy.
3. The standalone local grant provider is authoritative in v1. Optional Midnight proofs and DID-rooted grants may attest authority later, while local enforcement must fail closed when any required decision cannot be verified.
4. Current official Codex hook documentation confirms `permissionDecision` for supported `PreToolUse` calls. Hosted and specialized tool paths can bypass that hook path, so hooks never replace the broker.
5. Enforcement covers both the requested action and the result returned to the agent. A provider response must pass the Fence's output-disclosure policy before it is served.
6. Audit records store normalized hashes, decisions, reasons, counters, and proof references. They do not store raw prompts, secrets, credentials, or unrestricted provider results by default.

## DIDzM safeguards adopted for the standalone protocol

- Identity, credentials, authority, lifecycle status, and resource identity remain separate concepts.
- Human intent compiles into the smallest scoped, capped, expiring, revocable Fence.
- Delegated child Fences can only attenuate every authority dimension, never broaden it.
- Revoking a parent invalidates every dependent child, session, reservation, and approval.
- Every action is bound to a purpose, agent, tool, resource, counterparty, context nonce, expiry, and policy version as applicable.
- Replayed or duplicated action requests cannot execute twice.
- Fence state uses explicit lifecycle statuses: draft, active, suspended, revoked, expired, and exhausted.
- Receipts are append-only, hash-linked, signed, and sufficient to reconstruct derived views without retaining sensitive prompt content.
- Product and submission claims use explicit evidence labels: `REAL`, `SIMULATED`, `STUB`, `PLANNED`, or `EXPERIMENTAL`.

## Hackathon evidence rule

Pre-existing DIDzM work must remain distinguishable from new TaskFence Ai work. New implementation decisions, Codex collaboration, commits, tests, demo captures, and session IDs should be recorded from the beginning of this repository.
