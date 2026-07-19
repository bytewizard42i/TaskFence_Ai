# TaskFence Ai Business Plan

> Status: ACTIVE DRAFT
>
> Date: 2026-07-18
>
> Company context: EnterpriseZK Labs product concept, private pre-release.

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

## Product

The standalone product has three layers:

1. Core protocol: schemas, evaluator, reason codes, lifecycle, receipts, and tests.
2. Local broker: Bun service, MCP entry point, provider adapters, and DemoLand simulator.
3. Public demo: Next.js Fence builder, live agent run, decision timeline, revocation, and receipt viewer.

Future commercial layers:

- hosted policy registry
- team dashboards
- receipt search and retention
- enterprise connectors
- cloud deployment package
- compliance evidence exports
- high-assurance cryptographic proof integrations

## Market

The immediate market is agent governance and agent security. The broader market is safe agentic automation for consumers and businesses.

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

TaskFence can start open-source and sell hosted or enterprise capability.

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
| Hackathon | Local broker, web demo, OpenAI agent path, receipts, README, video |
| 30 days | Public package, examples, GitHub/Vercel/Stripe sandbox adapters, CI |
| 60 days | Hosted beta, team dashboard, receipt storage, Playwright validation |
| 90 days | Design partner pilots, enterprise threat model, SOC-ready logging plan |
| 6 months | Paid beta, connector marketplace, compliance exports |

## Metrics

Product metrics:

- Fences created
- actions evaluated
- denied overreach attempts
- successful useful actions
- average time to integrate a new provider
- revocation latency
- receipt verification success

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

## Near-term build priorities

1. Make DemoLand beautiful and unquestionably functional.
2. Add one live OpenAI agent path with prescribed tasks.
3. Implement local state, reservation, revocation, and receipts.
4. Prove negative cases before provider execution.
5. Add Stripe sandbox only after local proof is green.
6. Keep README and Devpost brutally clear about what is simulated versus live.
