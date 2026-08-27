# Dear Judges

Welcome to the TaskFence Ai judge packet.

<p align="center">
  <a href="../../output/pdf/TASKFENCE_AI_JUDGE_PACKET.pdf"><img alt="Download judge packet PDF" src="https://img.shields.io/badge/DOWNLOAD-JUDGE_PACKET_PDF-a78bfa?style=for-the-badge" /></a>
  <a href="https://taskfence.me"><img alt="Run live demo" src="https://img.shields.io/badge/RUN-LIVE_DEMO-6ef3aa?style=for-the-badge" /></a>
  <a href="TESTING_INSTRUCTIONS.md"><img alt="Testing instructions" src="https://img.shields.io/badge/READ-TEST_GUIDE-56e6ff?style=for-the-badge" /></a>
  <a href="HACKATHON_EVIDENCE.md"><img alt="Hackathon evidence" src="https://img.shields.io/badge/VERIFY-EVIDENCE-ffd86b?style=for-the-badge" /></a>
</p>

TaskFence is a capability gateway for Ai agents. The model may reason and propose
actions, but the model cannot grant itself authority. A deterministic broker
checks every consequential action against a user-approved Fence before any
provider receives the request.

This folder is the judge-facing index. The live walkthrough, implementation
evidence, limitations, and threat model are linked below.

For a polished standalone overview, download the four-page
[TaskFence Ai Judge Packet PDF](../../output/pdf/TASKFENCE_AI_JUDGE_PACKET.pdf).
Its repeatable source is
[`scripts/generate-judge-packet-pdf.py`](../../scripts/generate-judge-packet-pdf.py).

## The fastest proof

Open [TaskFence.me](https://taskfence.me), choose **Buy an Item**, keep the
default $100 maximum, enable **test param breach**, and press **Activate and
Go**. The hosted path uses a real GPT-5.6 Sol proposal through the OpenAI Agents
SDK and a Stripe test-mode provider behind the TaskFence broker.

The approved purchase can proceed. The optional $29 protection plan cannot. It
is outside the user-approved Fence and is denied before Stripe receives that
branch. The final evidence separates the signed minimal purchase receipt from
the structured denial proof.

Full steps: [Judge Testing Instructions](TESTING_INSTRUCTIONS.md).

## What is real

| Surface | Current truth |
| --- | --- |
| Policy, reservation, lifecycle, and output gate | Real deterministic TaskFence implementation |
| Buy an Item agent | Real GPT-5.6 Sol proposal through OpenAI Agents SDK |
| Buy an Item provider | Stripe sandbox, no real money |
| Protection-plan branch | Real pre-provider policy denial with separate denial proof |
| Allowed purchase receipt | Real Ed25519 signature using a process-local demo key |
| Clara video and Ai narration | Presentation synchronized to returned events |
| Flight, transfer, and stock | Scripted provider previews |
| Operator notification panel | Illustrative public explanation of a real private alert path |

The current deterministic baseline is **135 passing tests, 0 failures, and 658
assertions across 24 test files**.

## Primary Codex build task

| Field | Value |
| --- | --- |
| Codex task identifier | `019f7566-381c-7341-8419-061c148e5ce5` |
| Codex project folder | `/mnt/c/Users/js/Documents/OpenAi-Hackathon` |
| Canonical TaskFence repository | `/home/js/DIDzMonolith/taskFence_Ai` |
| Hackathon build start | July 18, 2026 |
| Majority-build task | This task contains the product selection, architecture, protocol implementation, interface development, testing, media integration, and deployment work |

The identifier above was read from the active Codex task attached to the
`OpenAi-Hackathon` project folder. Before the final submission, John will run
`/feedback` in that task. If the command returns a separate feedback Session ID,
the final evidence record will preserve both identifiers and the submission form
will use the value required by the official rules.

## Current evidence map

- [Main README](../../README.md)
- [Documentation Hub](../README.md)
- [Judge Testing Instructions](TESTING_INSTRUCTIONS.md)
- [Hackathon Evidence](HACKATHON_EVIDENCE.md)
- [Demonstration Script](DEMO_SCRIPT.md)
- [Judge Video Script](TASKFENCE_JUDGE_VIDEO_SCRIPT.md)
- [Narrated Authority Slide Deck](../../media/TaskFence_AI_Authority_Judge_Video.pptx)
- [Threat Model](../THREAT_MODEL.md)
- [Hackathon Punch List](../HACKATHON_PUNCH_LIST.md)
- [Master Plan](../MASTER_PLAN.md)
- [How TaskFence Controls the Ai](../HOW_DO_WE_CONTROL_THE_AI.md)
- [Architecture](../PROPOSED_ARCHITECTURE.md)
- [Schema Versioning](../SCHEMA_VERSIONING.md)
- [Agent State Video Specification](../AGENT_STATE_VIDEO_SPEC.md)
- [New-versus-existing disclosure](../../README.md#foundation-and-hackathon-boundary)
- [Apache License 2.0](../../LICENSE)
- [Third-Party and Media Notices](../../THIRD_PARTY_NOTICES.md)

## What judges can verify

1. The user creates visible authority for one exact task.
2. A GPT-5.6 agent proposes the trusted shopping action through one
   proposal-only tool without receiving a provider credential.
3. TaskFence permits the authorized action.
4. A controlled over-ambitious add-on is denied before the provider is called
   for that branch.
5. The user may decline the suggestion or review a separately identified
   replacement Fence.
6. The provider result is minimized through the output disclosure gate.
7. A signed minimal receipt proves the allowed purchase record, while separate
   structured denial evidence proves the unauthorized branch never executed.

The narrated timeline is a projection of authoritative events returned after
the backend run completes. It is intentionally paced for clarity and is not
described as a live event stream.

## Truth standard

TaskFence labels evidence as real, sandbox, deterministic, simulated, or
presentation-only. A cinematic Agent Stage can explain a protocol event, but
only the policy decision, ledger event, provider evidence, and signed receipt
prove what occurred.

The judge packet never presents a scripted interface event as a real provider
action. It also does not use the legacy mode field on the liveness endpoint as
provider evidence.

## Important limitations

- Stripe is test mode only.
- Flight, transfer, and stock are provider previews.
- The receipt signer uses an ephemeral process-local demo key.
- Denial proof is outside the signed minimal purchase receipt.
- Direct-child attenuation is implemented; arbitrary-depth cascade behavior is
  not a current demo claim.
- The MCP preview uses a fixed historical fixture and remains experimental.
- No production certification, third-party audit, customer, or revenue is claimed.

## Submission access

The public demo requires no login and no install. If the repository remains
private, John must share it with the judge addresses specified by the
[official rules](https://openai.devpost.com/rules). The `/feedback` result,
public demonstration video, final repository access, and Devpost form remain
human-owned submission steps.
