# TaskFence Ai Documentation Archive

> Status: Historical index
>
> Active source of truth: ../MASTER_PLAN.md

This folder records planning material that is useful for provenance but no longer controls the build.

## Preservation policy

TaskFence uses a non-destructive archive:

- The complete historical source remains at its original path and in Git history.
- An archive record here captures its status, purpose, checksum, and superseding documents.
- The original receives a short archival banner, but its underlying content is preserved.
- Historical findings may be reused only after checking them against the active architecture and current implementation.
- Nothing in this folder is evidence that a planned feature is implemented.

This avoids creating thousands of duplicated lines that can silently drift while preserving the original research and authorship trail.

## Archived records

| Record | Original | Why archived |
| --- | --- | --- |
| [SuperGrok Technical Packet](SUPERGROK_TECHNICAL_PACKET.archive.md) | [docs/SUPERGROK_TECHNICAL_PACKET.md](../SUPERGROK_TECHNICAL_PACKET.md) | A question packet and source dump prepared before the standalone architecture and DIDzM safeguard synthesis were finalized |

## Retained active references

[ARCHITECTURE_INSTRUCTIONS_FOR_CLARA.md](../ARCHITECTURE_INSTRUCTIONS_FOR_CLARA.md) is not archived as stale. Penny's note remains an important design reference and has been reconciled section by section in [MASTER_PLAN.md](../MASTER_PLAN.md). The Master Plan controls where the two differ.

[PROJECT_DECISIONS.md](../PROJECT_DECISIONS.md), [PROPOSED_ARCHITECTURE.md](../PROPOSED_ARCHITECTURE.md), and [DIDZM_SAFEGUARDS_INTEGRATION.md](../DIDZM_SAFEGUARDS_INTEGRATION.md) are active.

## Archive rule for future documents

Before classifying a document as stale:

1. Identify the active document that replaces its function.
2. Preserve the original content and Git provenance.
3. Record a checksum.
4. State which decisions are superseded.
5. Remove it from active navigation.
6. Add an archive record here.
