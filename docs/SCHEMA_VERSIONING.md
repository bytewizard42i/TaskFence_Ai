# TaskFence Protocol Schema Versioning

> STATUS: ACTIVE PROTOCOL POLICY

> Current implementation status is indexed in [docs/README.md](README.md).
> This policy governs protocol-record compatibility; it does not imply that
> every roadmap receipt, delegation, or storage feature is deployed.

## Current version

TaskFence v1 protocol records use `schemaVersion: "1.0"`.

The version identifies the machine-enforced record shape and semantics. It is not a marketing version, application release number, Fence identity, or database migration number.

## Enforcement rule

Every untrusted protocol record is version-checked before its authority fields are interpreted.

- Missing or malformed version: deny.
- Older version: deny at the live enforcement boundary.
- Unknown minor version: deny.
- Future major version: deny.
- Exact supported version: continue with the record-specific schema.

TaskFence never applies a silent best-effort migration during an action request. Silent conversion could accidentally broaden authority, reinterpret money or time units, revive terminal state, or discard evidence needed for audit.

## Migration rule

When a later protocol version exists, each supported migration must be a named, directional, offline transformation with tests.

Every migration must:

1. Validate the complete source record against its original schema.
2. Preserve the original record or its canonical hash as append-only evidence.
3. Normalize explicit units without floating-point conversion.
4. Preserve terminal lifecycle state and lineage.
5. Never add scope, money, action, time, counterparty, provider, approval, delegation, memory, retention, or disclosure authority.
6. Create a new Fence identity and version when semantics or authority could change.
7. Validate the complete transformed record against the destination schema.
8. Produce a migration event naming source version, destination version, tool version, timestamp, and resulting record hash.
9. Fail closed when a field has no proven destination meaning.

No legacy migrations exist yet because `1.0` is the first TaskFence protocol schema.

## Storage migrations

SQLite and Postgres table migrations are separate from protocol-record migrations. A database migration may reorganize storage without changing protocol semantics. It must preserve authoritative events, reservation state, receipt order, hashes, and lifecycle state.

Destructive storage migrations require a verified backup and reconstruction test before deployment. The hackathon build will prefer additive schema changes.

The current authority ledger and public-safety store use SQLite. Postgres is a
future adapter, not an active dependency. The current public shopping run
creates one minimal signed receipt for the allowed action; its controlled
denial proof is returned separately. The default receipt signer is
process-local, so schema compatibility must not be confused with durable signer
identity or cross-restart key continuity.

## Compatibility promise

TaskFence accepts only versions it can enforce deterministically. Compatibility convenience never takes priority over preserving the user's authority boundary.
