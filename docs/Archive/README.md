# TaskFence Ai Documentation Archive

> Status: Historical index
>
> Active source of truth: ../MASTER_PLAN.md

This folder records planning material that is useful for provenance but no longer controls the build.

## Preservation policy

TaskFence uses a non-destructive archive:

- The complete historical source is moved here intact with `git mv`.
- Git history preserves its former path, authorship, and every prior revision.
- This index records its status, purpose, checksum, and superseding documents.
- Historical findings may be reused only after checking them against the active architecture and current implementation.
- Nothing in this folder is evidence that a planned feature is implemented.

This keeps the active documentation concise without deleting historical work or
creating duplicated copies that can silently drift.

Archived source files remain byte-for-byte intact. Relative paths written
inside them describe their original context and may no longer resolve from the
archive folder; use this index for current navigation.

## Archived records

| Archived source | Former location | SHA-256 at archival | Why archived |
| --- | --- | --- |
| [Architecture Instructions for Clara](ARCHITECTURE_INSTRUCTIONS_FOR_CLARA.md) | `docs/ARCHITECTURE_INSTRUCTIONS_FOR_CLARA.md` | `ea0201db25ed01be93a495eb7530d57bb36eae947d6639538bf569d7dae3551f` | Penny's completed July 18 architecture brief, reconciled into the active Master Plan and current architecture |
| [Penny Founder Review](PENNY_REVIEW_2026-07-18.md) | `docs/PENNY_REVIEW_2026-07-18.md` | `f160132e91931b9619dba9dea1ab2d5c80265b5a88a05a40ed0925da5bc2760a` | Completed founder-level review snapshot whose recommendations were incorporated or explicitly resolved |
| [SuperGrok Technical Packet](SUPERGROK_TECHNICAL_PACKET.md) | `docs/SUPERGROK_TECHNICAL_PACKET.md` | `31b83cfe0fcf3e5873bf9285b391cd15d796f9a403af80f374bc6243829cb23e` | External-opinion question packet and source dump prepared before the standalone architecture and safeguard synthesis were finalized |
| [SuperGrok Archive Record](SUPERGROK_TECHNICAL_PACKET.archive.md) | `docs/Archive/SUPERGROK_TECHNICAL_PACKET.archive.md` | Metadata record | Original archival rationale and superseding-document map |

## Retained active references

[PROJECT_DECISIONS.md](../PROJECT_DECISIONS.md),
[PROPOSED_ARCHITECTURE.md](../PROPOSED_ARCHITECTURE.md),
[DIDZM_SAFEGUARDS_INTEGRATION.md](../DIDZM_SAFEGUARDS_INTEGRATION.md), and
[MASTER_PLAN.md](../MASTER_PLAN.md) remain active. They control whenever an
archived source differs from the implemented and verified system.

## Archive rule for future documents

Before classifying a document as stale:

1. Identify the active document that replaces its function.
2. Move the original content intact and preserve its Git provenance.
3. Record a checksum.
4. State which decisions are superseded.
5. Remove it from active navigation.
6. Add an archive record here.
