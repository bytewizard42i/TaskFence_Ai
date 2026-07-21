# TaskFence Ai Documentation

<p align="center">
  <strong>The control plane for useful Ai action.</strong><br />
  Current architecture, enforcement evidence, judge guidance, business context, and historical provenance.
</p>

<p align="center">
  <a href="https://taskfence.me"><img alt="Live demo" src="https://img.shields.io/badge/LIVE-TaskFence.me-6ef3aa?style=for-the-badge" /></a>
  <img alt="Shopping runtime" src="https://img.shields.io/badge/SHOPPING-OpenAI_%2B_Stripe_Sandbox-56e6ff?style=for-the-badge" />
  <img alt="Protocol tests" src="https://img.shields.io/badge/TESTS-135_Passing-ffd86b?style=for-the-badge" />
</p>

> **Documentation snapshot: July 20, 2026.** This page is the fastest route to
> the current truth. Planning documents remain valuable, but their dated status
> notes do not override verified implementation evidence or the active punch
> list.

## Start here

| If you are... | Read this first | Then inspect |
| --- | --- | --- |
| A judge | [Dear Judges](dear-judges/README.md) | [Testing Instructions](dear-judges/TESTING_INSTRUCTIONS.md) and [Hackathon Evidence](dear-judges/HACKATHON_EVIDENCE.md) |
| A developer | [Main README](../README.md) | [Architecture](PROPOSED_ARCHITECTURE.md), [API Integration](API_INTEGRATION_PLAN.md), and [Schema Versioning](SCHEMA_VERSIONING.md) |
| A security reviewer | [How TaskFence Controls the Ai](HOW_DO_WE_CONTROL_THE_AI.md) | [Threat Model](THREAT_MODEL.md), [Public Demo Safety](PUBLIC_DEMO_SAFETY_AND_ALERTING.md), and [DIDzM Safeguards](DIDZM_SAFEGUARDS_INTEGRATION.md) |
| A product or design reviewer | [Demo Tasks and UI](DEMO_TASKS_AND_UI_SPEC.md) | [Voice Experience](VOICE_EXPERIENCE.md) and [Agent State Videos](AGENT_STATE_VIDEO_SPEC.md) |
| An investor or partner | [Investor Packet](investor/README.md) | [Business Plan](business/BUSINESS_PLAN.md) and [Market Fit](business/MARKET_FIT_AND_BUYERS.md) |
| A future maintainer | [Master Plan](MASTER_PLAN.md) | [Project Decisions](PROJECT_DECISIONS.md), [Source Registry](source-of-truth/README.md), and [Archive](Archive/README.md) |

## Current runtime truth

TaskFence separates the policy proof from the presentation surrounding it. The
table below describes what is actually available now.

| Surface | Current state | Evidence label |
| --- | --- | --- |
| **Buy an Item** | Hosted broker composition uses a real OpenAI Agents SDK proposal and Stripe test-mode PaymentIntent behind the TaskFence gateway | `REAL OPENAI AGENT + STRIPE SANDBOX, NO REAL MONEY` |
| **Book a Flight** | Interactive UI and TaskFence explanation, provider execution is not connected | `SCRIPTED PROVIDER PREVIEW` |
| **Transfer Money** | Interactive UI and TaskFence explanation, provider execution is not connected | `SCRIPTED PROVIDER PREVIEW` |
| **Buy a Stock** | Interactive UI and TaskFence explanation, provider execution is not connected | `SCRIPTED PROVIDER PREVIEW` |
| **Enforcement kernel** | Deterministic subset checks, atomic SQLite reservations, lifecycle controls, replay resistance, output gating, direct-child attenuation, and an Ed25519 minimal purchase receipt | `REAL TASKFENCE ENFORCEMENT` |
| **Clara presentation** | State video plus browser speech synchronized to authoritative events | `PRESENTATION OF VERIFIED EVENTS` |
| **Public gateway** | Vercel web app reaches an isolated Hostinger broker through Cloudflare with Turnstile and bounded admission controls | `LIVE PUBLIC SANDBOX` |
| **Operator alerts** | Durable alert outbox, signed n8n delivery, Gmail notification, milestone signals, and circuit-breaker containment | `LIVE PRIVATE OPERATOR PATH` |
| **AgenticDID and Midnight** | Optional future identity and proof adapters, not runtime dependencies | `PLANNED INTEGRATION` |
| **Masumi** | Documented integration hypothesis only | `IDEATION` |

The deterministic test suite requires no OpenAI, Stripe, Vercel, Cloudflare, or
email credentials. The credentialed provider checks are deliberately separate
because they create external sandbox evidence and can incur API usage.

## The proof boundary

```text
human intent
    -> user-approved Fence
    -> agent proposes a typed action
    -> TaskFence normalizes and checks the action
    -> capacity is reserved atomically
    -> only an allowed request reaches the provider
    -> provider evidence is verified and minimized
    -> a signed minimal receipt records the allowed purchase
       while separate denial proof records the blocked branch
```

The model may reason, recommend, and ask the user to reconsider. It cannot mint
authority, edit the active Fence, access provider credentials, or bypass a
denial through the supported gateway.

## Active documentation

### Build and protocol

| Document | Role |
| --- | --- |
| [Master Plan](MASTER_PLAN.md) | Build history, phased sequence, acceptance gates, and remaining work |
| [Architecture](PROPOSED_ARCHITECTURE.md) | Service topology, trust boundaries, data model, and deployment shapes |
| [API Integration Plan](API_INTEGRATION_PLAN.md) | OpenAI and provider adapters, truth labels, credentials, and acceptance tests |
| [How TaskFence Controls the Ai](HOW_DO_WE_CONTROL_THE_AI.md) | Plain-English and technical explanation of enforcement |
| [Threat Model](THREAT_MODEL.md) | Assets, attackers, trust boundaries, mitigations, and residual risks |
| [Schema Versioning](SCHEMA_VERSIONING.md) | Fail-closed compatibility and authority-preserving migration rules |
| [DIDzM Safeguards](DIDZM_SAFEGUARDS_INTEGRATION.md) | Provenance-backed safeguards adapted into standalone TaskFence |
| [Source-of-Truth Registry](source-of-truth/README.md) | Original sources, exact dependencies, and adoption status |

### Product experience

| Document | Role |
| --- | --- |
| [Demo Tasks and Observer UI](DEMO_TASKS_AND_UI_SPEC.md) | Four task presets, boundary controls, activity stream, and terminal outcomes |
| [Voice Experience](VOICE_EXPERIENCE.md) | Browser narration, sequencing, accessibility, and future live-audio options |
| [Agent State Video Specification](AGENT_STATE_VIDEO_SPEC.md) | Visual state library, event mapping, proxy pipeline, and accessibility |
| [Public Demo Safety and Alerting](PUBLIC_DEMO_SAFETY_AND_ALERTING.md) | Turnstile, rate controls, daily budgets, pub-sub alerts, and shutdown behavior |

### Hackathon and release

| Document | Role |
| --- | --- |
| [Hackathon Punch List](HACKATHON_PUNCH_LIST.md) | Current submission-critical checklist and owner handoffs |
| [Dear Judges](dear-judges/README.md) | Judge-facing overview and evidence map |
| [Testing Instructions](dear-judges/TESTING_INSTRUCTIONS.md) | No-rebuild public walkthrough plus local verification commands |
| [Hackathon Evidence](dear-judges/HACKATHON_EVIDENCE.md) | New-versus-existing disclosure, Codex collaboration, tests, and runtime proof |
| [Demonstration Script](dear-judges/DEMO_SCRIPT.md) | 75 to 90-second shot list, narration, proof labels, and recording checks |
| [Project Decisions](PROJECT_DECISIONS.md) | Stable identity, repository, license, scope, and evidence conventions |
| [Third-Party and Media Notices](../THIRD_PARTY_NOTICES.md) | Package licenses, service marks, asset provenance, and final rights review |

### Business and ecosystem

| Document | Role |
| --- | --- |
| [Business Plan](business/BUSINESS_PLAN.md) | Product strategy, commercial model, milestones, metrics, and risks |
| [Market Fit and Buyers](business/MARKET_FIT_AND_BUYERS.md) | Buyer hypotheses, wedge, market evidence, competition, and go-to-market |
| [Investor Packet](investor/README.md) | Investor one-pager and diligence preparation |
| [Masumi Integration](MASUMI_POTENTIAL_INTEGRATION.md) | Non-committal integration analysis, explicitly outside the current runtime |
| [MCP Capability Audit](MCP_CAPABILITY_AUDIT.md) | Useful MCP surfaces, safety boundaries, and build priorities |

## Historical records

Penny's review, the SuperGrok packet, prior opinions, and archived plans are
preserved as dated inputs. They explain why choices were made, but they are not
current runtime claims. Historical records should never be silently rewritten
to resemble new implementation evidence.

- [Penny review](Archive/PENNY_REVIEW_2026-07-18.md)
- [Penny architecture brief](Archive/ARCHITECTURE_INSTRUCTIONS_FOR_CLARA.md)
- [SuperGrok technical packet](Archive/SUPERGROK_TECHNICAL_PACKET.md)
- [SuperGrok second opinion](../references/SUPERGROK_SECOND_OPINION.md)
- [Documentation archive](Archive/README.md)

## Verification baseline

From native WSL:

```bash
cd /home/js/DIDzMonolith/taskFence_Ai
source /home/js/.bashrc
bun install --frozen-lockfile
bun run typecheck
bun test
bun run build
```

The July 20 documentation pass observed **135 passing tests, 0 failures, and
658 assertions across 24 test files**. A release claim is current only when
these checks, the public walkthrough, and the external sandbox evidence all
match the commit being submitted.

## Submission gates still owned by a human

- Record and publish a clear demonstration video under three minutes with audio.
- Run Codex `/feedback` in the majority-build task and record the returned ID.
- Confirm repository access for the required judge addresses if the repository remains private.
- Complete the Devpost description, category, links, media, and final review.
- Keep the public demo available, free, and testable through the end of judging.
- Perform a final credential, third-party media rights, and license review.

The [official rules](https://openai.devpost.com/rules) remain authoritative for
deadlines and submission requirements.
