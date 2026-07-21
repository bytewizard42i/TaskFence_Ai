# TaskFence Ai Business Plan

> Status: ACTIVE PRODUCT AND BUSINESS DRAFT
>
> Last verified: 2026-07-20
>
> Company context: EnterpriseZK Labs product concept, private pre-release.
>
> Commercial truth: TaskFence has no confirmed customers, revenue, production
> certification, or completed enterprise security audit. Pricing, buyer, and
> fundraising statements in this document are planning hypotheses.

## One-line company description

TaskFence Ai is a runtime authorization layer that lets people and organizations give Ai agents bounded power over money, time, tools, data, and delegation.

## Problem

Ai agents are beginning to act across tools, APIs, files, cloud systems, commerce flows, and communications. Existing controls are often too coarse:

- prompts ask the model to behave but do not reliably stop provider execution
- identity systems prove who or what the agent is, but not what task authority it has right now
- human approvals become tiring and inconsistent
- audit logs often appear after damage is done
- cumulative limits such as spend and action count are easy to miss
- revocation is fragmented across tools and child agents

## Solution

TaskFence converts a user-approved task into a machine-enforceable Fence. Every consequential action is normalized into an action envelope and checked by the broker before any provider receives it.

The product enforces:

- exact allowed scopes
- time windows and expiry
- per-action and cumulative budgets
- permitted counterparties
- action counts
- sensitive-action approvals
- output disclosure limits
- revocation
- tamper-evident receipts

## Product and current proof

The standalone product currently has four working layers:

1. Core protocol: schemas, evaluator, reason codes, lifecycle, receipts, and tests.
2. Enforcement broker: Bun service, atomic SQLite authority ledger, MCP preview
   surface, provider adapters, and a safe deterministic fallback.
3. Public experience: a Next.js Fence builder, live agent run, decision timeline,
   lifecycle controls, disclosure-gated evidence, and receipt viewer on
   [TaskFence.me](https://taskfence.me).
4. Protected delivery: Vercel, Cloudflare, a hardened Hostinger container,
   Managed Turnstile, persistent abuse controls, and private signed n8n alerts.

### Verified hackathon snapshot

| Surface | Verified status |
| --- | --- |
| Flagship task | **Buy an Item** is publicly available through the RealDeal path |
| Ai execution | OpenAI Agents SDK using a proposal-only tool |
| Provider execution | Stripe sandbox PaymentIntent, test credentials only, no real money |
| Controlled negative proof | An optional protection plan is denied before Stripe is called |
| Other task tiles | Flight, transfer, and stock are clearly labeled scripted provider previews |
| Quality baseline | 135 automated tests passing with 658 assertions |
| Release posture | Private pre-release prototype, not a production security product |

Future commercial layers:

- hosted policy registry
- team dashboards
- receipt search and retention
- enterprise connectors
- managed deployment and recovery tooling
- compliance evidence exports
- high-assurance cryptographic proof integrations

The current receipt signature is real Ed25519 verification, but the public
prototype uses an ephemeral process-local demonstration key. The action ledger
is also process-local for the current hackathon run. Durable signing-key custody,
durable action-ledger recovery, external security review, and production service
assurances remain future work.

## Market

The immediate market hypothesis is agent governance and agent security. The
broader opportunity is safe agentic automation for consumers and businesses.
Current supporting research and its limitations are recorded in
[Market Fit and Buyer Research](MARKET_FIT_AND_BUYERS.md).

### Why now: the intent economy

The computing model is shifting from users issuing individual commands toward
users declaring intent. Ai agents increasingly translate that intent into plans,
tool calls, purchases, transfers, bookings, code changes, and other concrete
actions. This makes Ai a likely center of future intent-based interaction, but it
also creates a new authorization problem: understanding what a user wants is not
the same as possessing unlimited permission to accomplish it.

TaskFence supplies the missing boundary between intent and effect. It turns a
user-approved outcome into bounded, time-limited, revocable authority, then
checks each action before execution. The market opportunity grows with agentic
adoption because every capable intent interpreter needs a trustworthy way to
prove what it may do.

Priority entry points:

- developer agents
- agentic commerce
- internal operations agents
- procurement and FinOps workflows
- regulated knowledge work

## Beachhead

The beachhead demo is shopping because the user story is instantly legible:

> Spend no more than USD 75, finish within 90 minutes, buy groceries only, do not touch anything outside the list.

The beachhead developer product is a Codex/MCP work-order Fence:

> Edit only allowed files, run tests only N times, never read secrets, never deploy, never push without approval.

## Business model

TaskFence can start with an open-source core and sell hosted or enterprise
capability. This model is a hypothesis and has not yet been tested with paying
customers.

| Product | Buyer | Revenue model |
| --- | --- | --- |
| Open core | Developers | Free, Apache-2.0 |
| Cloud dashboard | Teams | Monthly SaaS |
| Provider adapters | Teams and platforms | Paid packages or hosted tier |
| Enterprise deployment | Security, compliance, platform engineering | Annual contracts |
| Receipt and compliance pack | Regulated teams | Add-on |

## Moat

Potential durable advantages:

- protocol vocabulary around task-scoped agent authority
- developer trust from a small, inspectable evaluator
- cross-agent MCP integration
- evidence and receipts, not just policy screens
- bridge from consumer-legible controls to enterprise-grade audit
- optional future DIDzM/Midnight high-assurance rails

## Milestones

| Milestone | Goal |
| --- | --- |
| Hackathon | Complete the judge packet, public video, Devpost entry, repository access, and final browser proof |
| First 30 days after submission | Public package, developer quickstart, CI evidence, durable signing-key design, and release review |
| First 60 days after submission | Hosted beta, team dashboard, durable receipt storage, and browser-level validation |
| First 90 days after submission | Design-partner discovery, enterprise threat model, external security review plan, and recovery drills |
| Six months after submission | Evidence-backed paid-beta decision, connector strategy, and compliance-export prototype |

## Metrics

Product metrics:

- Fences created
- actions evaluated
- denied overreach attempts
- successful useful actions
- average time to integrate a new provider
- revocation latency
- receipt verification success

Production analytics are not yet claimed. Any hosted metrics must remain
privacy-minimized and must not retain raw prompts, secrets, unrestricted provider
responses, or raw client addresses merely to improve a dashboard.

Business metrics:

- GitHub stars and package installs
- demo conversions
- design partner meetings
- active teams
- paid pilots
- monthly recurring revenue

## Fundraising story

TaskFence is a seed-stage story if the hackathon demo proves three things:

1. Agents can remain useful under explicit bounds.
2. The enforcement boundary is small enough to trust and easy enough to adopt.
3. The same protocol can serve consumer demos, developer tools, and enterprise governance.

Potential investors:

- seed funds focused on developer tools
- cybersecurity investors
- Ai infrastructure funds
- fintech/commerce automation investors
- Web3 identity/privacy investors interested in agentic authority

## Near-term submission and release priorities

The earlier implementation priorities are now complete for the flagship vertical
slice. The immediate sequence is:

1. Complete a fresh-browser RealDeal acceptance run through TaskFence.me.
2. Record a concise public demonstration with audio and visible truth labels.
3. Finish judge instructions, Codex collaboration evidence, and the new-versus-existing disclosure.
4. Share the private repository with the required judging addresses or complete
   the planned public release after a final secret and licensing audit.
5. Preserve the distinction between the RealDeal shopping task and the three
   scripted provider previews everywhere the product is described.
6. Do not add more providers until the flagship story, submission evidence, and
   service availability are locked.
