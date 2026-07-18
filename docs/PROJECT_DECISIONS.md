# TaskFence Ai Project Decisions

This file records decisions that should remain stable while TaskFence Ai is designed and built.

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

`DIDzM` means either `DIDzMonolith` or the broader `DIDz` ecosystem, depending on context. TaskFence Ai is a DIDzM product that uses AgenticDID for agent authority and `midnight-modules/scoped-grant v2` for privacy-preserving bounded delegation.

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
3. Midnight proofs and DID-rooted grants should attest authority and policy state, while local enforcement must fail closed when a decision cannot be verified.
4. The phrase `permissionDecision` should not be treated as a confirmed Codex API name until an official schema establishes it. The currently documented Codex event is `PermissionRequest`.

## Hackathon evidence rule

Pre-existing DIDzM work must remain distinguishable from new TaskFence Ai work. New implementation decisions, Codex collaboration, commits, tests, demo captures, and session IDs should be recorded from the beginning of this repository.
