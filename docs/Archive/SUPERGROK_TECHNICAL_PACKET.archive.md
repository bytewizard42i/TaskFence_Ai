# Archive Record: SuperGrok Technical Packet

| Field | Value |
| --- | --- |
| Archived source | [SUPERGROK_TECHNICAL_PACKET.md](SUPERGROK_TECHNICAL_PACKET.md) |
| Former location | `docs/SUPERGROK_TECHNICAL_PACKET.md` |
| Prepared | 2026-07-18 |
| Archive classification | Historical research and external-opinion packet |
| Current checksum | SHA-256 31b83cfe0fcf3e5873bf9285b391cd15d796f9a403af80f374bc6243829cb23e |
| Content preservation | Full source moved intact; the former path remains in Git history |

## Why it is historical

The packet was written to collect an external opinion. It includes:

- a snapshot of pre-existing AgenticDID and scoped-grant material
- known security findings
- an early repository proposal
- hackathon questions
- long embedded source excerpts
- a requested response format

It is valuable provenance, but several planning assumptions have since changed:

- TaskFence v1 is independently runnable without Midnight or AgenticDID.
- The public demo uses a local authority provider as the primary path.
- The authoritative lifecycle now includes output gating, atomic reservations, replay-resistant context binding, signed receipts, memory minimization, and reconstruction tests.
- Midnight, AgenticDID, HelixCTW, and RWAz are optional provider integrations after the standalone proof.
- The active build sequence is intentionally smaller and ordered around adversarial tests before interface polish.

## Current replacements

- [Master Plan](../MASTER_PLAN.md)
- [Proposed Architecture](../PROPOSED_ARCHITECTURE.md)
- [DIDzM Safeguards Integration](../DIDZM_SAFEGUARDS_INTEGRATION.md)
- [Project Decisions](../PROJECT_DECISIONS.md)

Use the packet for provenance and historical findings. Do not use its repository shape or dependency assumptions as current instructions without reconciling them against the documents above.
