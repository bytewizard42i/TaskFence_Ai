# TaskFence Ai Investor One-Pager

## Company

TaskFence Ai, from EnterpriseZK Labs.

## Tagline

User-controlled agentic autonomy.

## What it does

TaskFence lets users and organizations give Ai agents bounded power. A Fence defines what an agent may do, how much it may spend, how long it may act, which tools and counterparties it may use, and what results it may reveal.

## Why now

Enterprises are adopting Ai agents faster than their governance controls. Gartner, Deloitte, and Cloud Security Alliance all point to the same gap: agents are beginning to act, but most organizations lack mature runtime controls for agent authority, monitoring, and revocation.

The supporting sources, survey scope, and interpretation limits are documented in
[Market Fit and Buyer Research](../business/MARKET_FIT_AND_BUYERS.md). These
signals support the timing thesis, but they do not establish TaskFence's market
size or customer demand by themselves.

## Product

TaskFence is a runtime broker and protocol:

- Fence schema
- action envelope
- deterministic evaluator
- MCP server
- provider adapters
- revocation
- receipts
- public demo and developer package

### Working proof

- [TaskFence.me](https://taskfence.me) is live through Vercel and Cloudflare.
- The flagship **Buy an Item** task uses a real OpenAI Agents SDK proposal and
  Stripe sandbox PaymentIntent behind the TaskFence enforcement gateway.
- The optional parameter-breach scenario proves that a denied protection plan
  produces no provider call while the authorized purchase can still complete.
- Flight, transfer, and stock are clearly labeled scripted provider previews.
- 135 automated tests pass with 658 assertions.

## Wedge

Money, time, and scope controls for Ai assistants.

The first demo is a shopping assistant that cannot exceed its budget, leave its scope, or continue after revocation.

## Buyer

Initial buyers are developer tools teams, platform engineers, CISOs, compliance teams, agentic commerce builders, and organizations piloting internal agents.

## Differentiation

TaskFence is not a prompt-level guardrail. It is an execution boundary that checks normalized tool actions before provider execution and produces auditable receipts afterward.

This is the product's design thesis, not a claim that no competing product has
similar controls. A named prior-art and competitive audit remains required before
using words such as "first," "only," or "category leader."

## Business model

Open-source core, paid hosted governance, team dashboards, provider adapters, compliance evidence, and enterprise deployment.

## Milestone ask

Near-term objective: complete the hackathon submission and turn the verified
OpenAI plus Stripe sandbox prototype into a public developer package. The next
distinct proof should be a Codex or developer work-order Fence, followed by a
hosted beta suitable for design-partner testing.

## Current status

Private pre-release with a working public demonstration. Core schemas,
deterministic evaluation, atomic SQLite reservations, lifecycle controls, output
gating, signed receipts, a Bun broker, a narrow MCP preview surface, a Next.js
experience, protected hosting, OpenAI agent execution, Stripe sandbox execution,
and private operator alerting are implemented for the flagship vertical slice.

The prototype does not yet have a durable production action ledger, durable
receipt-signing identity, external security assessment, production certification,
service-level commitment, customer deployment, or paid usage.

## Caution

No customer, revenue, design-partner, production certification, or production
security claim should be made until validated. Current traction is founder-owned
research, a deployed hackathon prototype, repeatable tests, and working sandbox
evidence.
