# TaskFence Ai

<p align="center">
  <img src="media/taskfence-hero.png" alt="TaskFence Ai, user-controlled agentic autonomy" width="100%" />
</p>

<p align="center">
  <strong>User-Controlled Agentic Autonomy</strong><br />
  Money, time, and scope control for Ai assistants.<br />
  <em>Help, always within bounds.</em>
</p>

<p align="center">
  <a href="https://taskfence.me"><img alt="Website" src="https://img.shields.io/badge/TaskFence.me-6C63FF?style=for-the-badge" /></a>
  <a href="LICENSE"><img alt="Apache License 2.0" src="https://img.shields.io/badge/License-Apache_2.0-00D4AA?style=for-the-badge" /></a>
  <img alt="Status" src="https://img.shields.io/badge/Status-Private_Pre--release-151B2B?style=for-the-badge" />
  <img alt="Hackathon" src="https://img.shields.io/badge/OpenAI-Build_Week-FF6B6B?style=for-the-badge" />
</p>

<p align="center">
  <a href="#the-promise">Promise</a> ·
  <a href="#experience-the-demo">Demo</a> ·
  <a href="#how-taskfence-works">Protocol</a> ·
  <a href="#security-model">Security</a> ·
  <a href="#project-navigation">Docs</a> ·
  <a href="#roadmap">Roadmap</a>
</p>

> **Give Ai power, without giving it free rein.**

TaskFence Ai is an enforcement layer for Ai agents. It translates human intent into narrowly scoped, time-bound, auditable, and revocable authority, then evaluates every consequential action against that authority before execution.

An Ai agent can help. TaskFence decides exactly how much help is allowed.

## The promise

Today, users are often asked to choose between useful agents and safe agents. TaskFence makes that a false choice.

| Human control | What the Fence can enforce |
| --- | --- |
| **Money** | Per-action and cumulative spending limits |
| **Time** | Start time, deadline, duration, and automatic expiry |
| **Scope** | Allowed tools, operations, resources, destinations, and data fields |
| **Counterparty** | Who or what the agent may interact with |
| **Delegation** | Whether power may be delegated, always as a strict subset |
| **Disclosure** | Which results may be returned, stored, or revealed |
| **Revocation** | Immediate pause, cancellation, exhaustion, or cascade revocation |

### One request, one bounded authority

> Let this agent book one hotel in Boston for no more than $350 total, before 6:00 PM, without touching my email or delegating broader power.

TaskFence compiles that request into a machine-enforceable **Fence**. The agent may search approved hotel tools, reserve no more than the authorized amount, interact only with permitted counterparties, and complete only before expiry. An attempt to read email, exceed the budget, reuse an authorization, or expand its own authority is denied and explained.

The identity answers **who is acting**. The Fence answers **what that identity may do right now**. TaskFence keeps those two questions separate.

### Shopping instructions it will not break

<p align="center">
  <img src="media/taskfence-shopping-ad.png" alt="A woman host gives her happy Ai shopping assistant a list beside game-style TaskFence controls for max spend, timeout, scope, and other granular limits" width="100%" />
</p>

Load the assistant with a shopping list, a maximum spend, a timeout, a groceries-only scope, and any other granular controls the task needs. The agent stays capable and cheerful. The authority stays with its host.

This is the primary consumer demo planned in the [Master Plan](docs/MASTER_PLAN.md): a valid grocery basket succeeds, a non-grocery item and over-budget basket are denied before provider execution, the returned result is disclosure-limited, and one-click revocation stops the next action.

## Experience the demo

The public demo skeleton is now implemented and is designed to make enforcement visible, not merely describe it. Clara's cinematic Agent Stage projects authoritative TaskFence events through silent state videos, British browser narration, and explicit labels separating presentation from protocol evidence.

1. **Choose a task preset** such as booking travel, purchasing an approved item, or paying a sandbox invoice.
2. **Set the Fence** with a budget, deadline, allowed tools, permitted counterparty, and disclosure level.
3. **Launch an OpenAI agent** that can reason about the task and propose real tool calls.
4. **Watch TaskFence intercept each action** before the provider receives it.
5. **See allow, deny, or approval-required decisions** with a plain-language explanation.
6. **Inspect the receipt** showing consumed authority, remaining limits, policy version, and outcome.
7. **Pause or revoke the Fence** and see subsequent actions fail closed.

The primary real-provider scenario will use [Stripe sandbox testing](https://docs.stripe.com/testing). Alpaca paper trading, Amadeus test flights, and Plaid Transfer Sandbox follow behind the same provider boundary. The exact order, safety rules, credential handoff, failure behavior, and acceptance gates are defined in the [API Integration Plan](docs/API_INTEGRATION_PLAN.md).

### Verify the current skeleton

From native WSL at `/home/js/DIDzMonolith/taskFence_Ai`:

```bash
source /home/js/.bashrc
bun install --frozen-lockfile
bun run typecheck
bun test
bun run build
```

The current baseline includes the versioned Fence and Action schemas, deterministic evaluator, atomic SQLite ledger, reconstructible event projection, Ed25519 signed receipts, DemoLand safety boundary, Bun broker, MCP stdio entry point, and Next.js interface. Buy an Item runs through the real local policy, reservation, denial proof, interchangeable shopping-provider boundary, output gate, settlement, receipt signing, and receipt verification path. The OpenAI agent adapter has completed three consecutive isolated live verification runs. TaskFence has also completed the combined end-to-end proof with a real OpenAI agent and a credentialed Stripe sandbox PaymentIntent. No OpenAI, Stripe, cloud database, or Vercel credential is required for the deterministic test suite.

### What judges can test

- A valid action inside every limit
- An action that exceeds a single transaction cap
- Several valid actions that exceed a cumulative cap
- A request against a forbidden tool or counterparty
- A replayed or expired action
- A child agent requesting broader authority than its parent
- A revoked Fence stopping the next action immediately
- A sensitive result being reduced to its authorized disclosure

## How TaskFence works

<p align="center">
  <img src="media/taskfence-protocol-flow.png" alt="TaskFence Protocol action flow" width="100%" />
</p>

The broker is the enforcement boundary. Model instructions, agent reasoning, and provider-side safety checks can support the decision, but none of them replace broker enforcement.

```text
AUTHORIZE -> NORMALIZE -> RESERVE -> EXECUTE -> VERIFY -> DISCLOSE -> RECEIPT -> SETTLE
```

1. **Authorize:** resolve the actor, active Fence, revocation state, and policy version.
2. **Normalize:** convert the proposed tool call into a deterministic action envelope.
3. **Reserve:** atomically reserve budget, count, or other cumulative capacity.
4. **Execute:** send only an approved, minimized request to the provider adapter.
5. **Verify:** check the provider result against the approved action and expected outcome.
6. **Disclose:** return only the fields and detail level permitted by the Fence.
7. **Receipt:** append a tamper-evident decision and execution record.
8. **Settle:** finalize usage, release unused reservations, and close exhausted or completed authority.

### Core invariant

```text
requested action must be a subset of an active Fence
```

If TaskFence cannot prove that invariant, the action does not run.

### Smart advice without self-expanded authority

An Ai may send TaskFence a bounded reconsideration request when it believes a
specific exception could help, such as product protection after repeated
breakage or refundable-flight coverage for a user who often cancels. The request
contains a short explanation, benefit, tradeoff, labeled task-visible evidence,
and exact proposed Fence changes.

That message is advice only. The original action remains denied, no provider is
called for the extra, and the active Fence does not change. The user may decline,
edit, or approve a separately identified replacement Fence in the GUI. The new
action then starts the entire TaskFence pipeline again.

## Architecture at a glance

TaskFence is designed as a standalone product. DIDzM patterns strengthen its authority model, but the web demo and local broker do not require HelixCTW, Midnight, or another DIDzM application to be online.

| Layer | Responsibility | Proposed technology |
| --- | --- | --- |
| **Experience** | Fence builder, live agent session, decision timeline, receipts | Next.js and React; focused CSS now, Tailwind CSS and shadcn/ui deferred |
| **Agent** | Prescribed tasks, reasoning, and tool proposals | OpenAI Agents SDK for TypeScript |
| **Enforcement** | Policy compilation, action evaluation, reservations, revocation | Bun, TypeScript, Zod |
| **Integration** | MCP, Codex hooks, provider adapters, Stripe sandbox | MCP TypeScript SDK, OpenAI and Stripe SDKs |
| **Evidence** | Fence state, idempotency, usage, signed receipts | `jose` installed for the receipt phase; SQLite, Neon, and Drizzle deferred |
| **Delivery** | Public interface plus isolated enforcement gateway | Vercel, Hostinger VPS, Docker Compose, Cloudflare Tunnel, GitHub Actions, GHCR |

John opened the build-start gate on 2026-07-18. Exact direct versions are pinned in `package.json`, the resolved graph is recorded in `bun.lock`, and rejected compatibility choices remain documented. The Stripe Node.js SDK is active only inside the broker's sandbox gateway. The broker now has a non-root, read-only Docker package and a private Hostinger VPS runtime. Neon, Drizzle, Tailwind, and shadcn/ui remain deferred until their implementation phases demand them.

For the full topology and deployment boundary, read the [Proposed Architecture](docs/PROPOSED_ARCHITECTURE.md).

## Why now: intent becomes action

Software is moving from command-by-command interaction toward intent-based
action. Instead of manually navigating every screen and API, people increasingly
state the outcome they want, while Ai agents interpret that intent, assemble a
plan, and act across tools and providers.

That shift makes authorization more important, not less. Human intent is often
ambiguous, while an agent's execution is concrete and potentially consequential.
TaskFence sits between the two: it converts approved intent into explicit,
limited authority and checks every resulting action before the outside world is
affected. Ai may become the center of intent-driven action, but the user remains
the source of authority.

## Why this is different

TaskFence is not another prompt asking the model to behave. It is a protocol boundary designed around enforceable authority.

- **Controls capability, not conversation:** it governs tool actions and provider requests, not only model text.
- **Separates identity from permission:** proving who an agent is does not automatically grant it power.
- **Accounts for cumulative use:** ten individually valid actions cannot silently exceed a total budget.
- **Attenuates delegation:** a child Fence can only be narrower than its parent.
- **Revokes through the whole chain:** revoking a parent invalidates descendants.
- **Binds decisions to context:** intent, tool, provider, counterparty, nonce, expiry, and policy version travel together.
- **Gates outputs too:** an approved request does not authorize unlimited disclosure of the response.
- **Produces inspectable evidence:** decisions are paired with plain-language explanations and tamper-evident receipts.
- **Labels truth honestly:** simulated, adapter-enforced, and cryptographically enforced behavior remain visibly distinct.

## Security model

These are target invariants for the build, not claims that the current planning repository already enforces them.

| Safeguard | Required behavior |
| --- | --- |
| **Fail closed** | Missing, stale, malformed, unknown-critical, or unverifiable authority denies execution |
| **Least authority** | Every Fence is limited to the minimum tools, resources, duration, and disclosure needed |
| **Atomic accounting** | Capacity is reserved before execution to prevent races and double spending |
| **Replay resistance** | Context-bound nonces and idempotency keys make repeated actions detectable |
| **Attenuation only** | Delegation can narrow authority, never expand it |
| **Cascade revocation** | Revoking an ancestor invalidates every descendant Fence |
| **Data minimization** | Provider secrets, prompts, authority, receipts, and public projections remain separated |
| **Output gating** | Returned data is filtered to the disclosure explicitly authorized |
| **Reconstructible state** | Operational caches can be rebuilt from authoritative Fence state and receipts |
| **Auditable failure** | Denials and faults produce stable reason codes without leaking protected data |

The strongest patterns were mined from John’s work across DIDz, AgenticDID, RWAz, HelixCTW, and DIDzM, then translated into a standalone TaskFence design. The adoption decisions and source provenance are documented in [DIDzM Safeguards Integration](docs/DIDZM_SAFEGUARDS_INTEGRATION.md).

## OpenAI and Codex collaboration

TaskFence is being built for the OpenAI Build Week Developer Tools track as a Codex security plugin and enforcement service.

### Primary Codex build task

| Field | Value |
| --- | --- |
| **Codex task identifier** | `019f7566-381c-7341-8419-061c148e5ce5` |
| **Codex project folder** | `/mnt/c/Users/js/Documents/OpenAi-Hackathon` |
| **Canonical TaskFence repository** | `/home/js/DIDzMonolith/taskFence_Ai` |
| **Build evidence** | [Dear Judges](docs/dear-judges/README.md) |

This is the primary Codex task in which the majority of TaskFence's product
selection, architecture, protocol implementation, interface development,
testing, media integration, and deployment work occurred. Before submission,
the `/feedback` result from this task will be recorded in the judge evidence. If
Codex returns a separate feedback Session ID, both identifiers will be preserved
and the submission form will use the value required by the official rules.

The integration model is intentionally simple:

```text
User -> OpenAI agent -> proposed tool action -> TaskFence broker -> approved provider
                                               |              |
                                               v              v
                                         decision event   signed receipt
```

- The OpenAI agent plans and proposes actions.
- Codex hooks or MCP expose TaskFence at the tool boundary.
- TaskFence evaluates the active Fence and either denies, requests human approval, or forwards the minimized action.
- The provider adapter returns a result through the output disclosure gate.
- The user sees exactly why the action was allowed or stopped.

The useful agent experience remains intact. The authority to cause external effects stays user controlled.

## Project navigation

| Document | Purpose | Status |
| --- | --- | --- |
| [Master Plan](docs/MASTER_PLAN.md) | Single source of truth, product plan, build sequence, acceptance gates, and instructions for the build | **Active** |
| [Hackathon Punch List](docs/HACKATHON_PUNCH_LIST.md) | Current readiness audit, submission-critical priorities, cut list, owner handoffs, and deadline schedule | **Active execution checklist** |
| [Dear Judges](docs/dear-judges/README.md) | Judge-facing index, primary Codex task identifier, evidence map, testing promise, and truth standard | **Submission packet in progress** |
| [How Do We Control the Ai?](docs/HOW_DO_WE_CONTROL_THE_AI.md) | Plain-English explanation of capability containment, deterministic enforcement, fail-closed denial, and the guarantee boundary | **Active security explainer** |
| [Public Demo Safety and Alerting](docs/PUBLIC_DEMO_SAFETY_AND_ALERTING.md) | Bot controls, persistent daily budget, anomaly pub-sub, signed n8n alerts, automatic shutdown, and operator recovery | **Private signed broker-to-n8n-to-Gmail delivery proven; public route remains disabled pending edge controls** |
| [Proposed Architecture](docs/PROPOSED_ARCHITECTURE.md) | Runtime, service boundaries, data model, integrations, deployment, and technical decisions | **Active proposal** |
| [DIDzM Safeguards Integration](docs/DIDZM_SAFEGUARDS_INTEGRATION.md) | Provenance-backed flow and safeguards adapted from HelixCTW, RWAz, DIDz, and DIDzM | **Active reference** |
| [Demo Tasks and Observer UI](docs/DEMO_TASKS_AND_UI_SPEC.md) | Four prescribed tasks, dropdown parameters, local-agent boundary, timeline, explainer, and one-sided activity window | **Active product specification** |
| [API Integration Plan](docs/API_INTEGRATION_PLAN.md) | OpenAI, Stripe, Alpaca, Amadeus, and Plaid sandbox flows, credential boundaries, implementation order, and acceptance gates | **Active implementation plan** |
| [Voice Experience](docs/VOICE_EXPERIENCE.md) | British browser narration, hover guidance, truth labels, and future OpenAI Realtime architecture | **Browser narration implemented** |
| [Agent State Video Specification](docs/AGENT_STATE_VIDEO_SPEC.md) | Production filenames, visual story, proxy pipeline, event mapping, accessibility, and acceptance checklist | **31-state library and Agent Stage implemented** |
| [Schema Versioning](docs/SCHEMA_VERSIONING.md) | Fail-closed compatibility boundary and authority-preserving migration rules | **Active protocol policy** |
| [Source-of-Truth Registry](docs/source-of-truth/README.md) | Pinned original protocol documents, upstream documentation, dependency versions, and adoption rules | **Active authority ledger** |
| [MCP Capability Audit](docs/MCP_CAPABILITY_AUDIT.md) | Current MCP choices, useful servers, safety notes, and build order | **Active research** |
| [Market Fit and Buyers](docs/business/MARKET_FIT_AND_BUYERS.md) | Current market evidence, target buyers, wedge, competitors, and GTM | **Active research** |
| [Business Plan](docs/business/BUSINESS_PLAN.md) | Product, market, business model, milestones, metrics, and fundraising story | **Active draft** |
| [Investor Packet](docs/investor/README.md) | One-pager, diligence checklist, and investor materials index | **Active draft** |
| [Project Decisions](docs/PROJECT_DECISIONS.md) | Product identity, repository, licensing, workflow, and agreed constraints | **Active record** |
| [Documentation Archive](docs/Archive/README.md) | Stale and superseded planning material retained for provenance | **Historical** |
| [Brand and Ad Kit](media/AD_CAMPAIGN.md) | Campaign copy, social captions, visual system, media alt text, and truth-labeling guidance | **Active media reference** |

The [Master Plan](docs/MASTER_PLAN.md) governs the build. When another planning document conflicts with it, stop, record the conflict, and resolve the decision before implementation.

## Roadmap

| Phase | Deliverable | Status |
| --- | --- | --- |
| **0. Substrate** | Consolidate prior research, architecture, safeguards, decisions, and hackathon boundary | **Complete baseline** |
| **1. Protocol kernel** | Fence schema, compiler, deterministic evaluator, lifecycle, attenuation, revocation, and receipts | **In progress, schema phase complete, output gate and direct-child attenuation green** |
| **2. Local enforcement** | Bun broker, SQLite state, swappable DemoLand adapters, race-safe accounting, signed receipts, reconstruction, Agent Stage, and test harness | **In progress, Buy an Item end-to-end and 115 tests green** |
| **3. Live Ai agent** | OpenAI agent with prescribed tasks routed through the broker | **Local path complete, three consecutive live runs verified; hosted broker private and public tunnel pending** |
| **4. Public experience** | Vercel demo, Fence builder, decision timeline, receipt viewer, and Stripe sandbox | **Latest clean commit live on TaskFence.me; protected broker tunnel and real-provider browser wiring pending** |
| **5. Developer package** | MCP server, Codex hooks, Docker Compose, adapters, examples, and quickstart | **In progress, secure broker container and Compose package implemented** |
| **6. Hardening** | Adversarial tests, privacy tests, reconstruction drills, abuse controls, alerting, observability, CI, and release evidence | **In progress, persistent safety circuit and signed alert outbox implemented** |
| **7. Launch** | Devpost submission, public repository, TaskFence.me, documentation, and Apache-2.0 release | Planned |

Detailed sequencing, stop conditions, and acceptance tests live in the [Master Plan](docs/MASTER_PLAN.md).

## Foundation and hackathon boundary

TaskFence Ai is a new product being built during the hackathon. It builds upon pre-existing, John-owned research and components while keeping hackathon-period work clearly attributable.

### Pre-existing foundation

- [`midnight-modules/scoped-grant v2`](https://github.com/bytewizard42i/DIDzMonolith), the bounded delegation foundation in the DIDzM ecosystem.
- [AgenticDID](https://github.com/bytewizard42i/AgenticDID_io_me), including an earlier intent compiler, proof-of-authority work, and demo interface patterns.
- [DIDz](https://github.com/bytewizard42i/didz-dapp-system), identity, trusted issuer, selective disclosure, lifecycle, and recovery patterns.
- [RWAz](https://github.com/bytewizard42i/RWAz), object identity, authority, provenance, and constitutional safeguards.
- [HelixCTW](https://github.com/bytewizard42i/HelixCTW), privacy gateway, reconstructibility, disclosure, and truth-labeling patterns.
- [DIDzMonolith](https://github.com/bytewizard42i/DIDzMonolith), the ecosystem architecture and shared protocol substrate.

Some linked repositories are private and require authorization.

### New TaskFence work

- Standalone TaskFence Protocol and Fence schema
- Policy compiler and deterministic enforcement broker
- OpenAI agent integration and prescribed demo tasks
- Codex hooks and MCP integration
- Human approval and revocation experience
- Provider adapters and Stripe sandbox scenario
- Tamper-evident receipt and audit experience
- Public Vercel demo, optional Docker package, tests, and submission materials

The [OpenAI Build Week official rules](https://openai.devpost.com/rules) govern the submission, including disclosure of new work versus prior work.

## Official technology references

These links record the authoritative sources evaluated for TaskFence. The exact installed baseline and adoption status are tracked in the [Source-of-Truth Registry](docs/source-of-truth/README.md); inclusion here does not mean every hosted integration has been activated.

<details>
<summary><strong>OpenAI and Codex</strong></summary>

- [OpenAI Agents SDK for TypeScript](https://openai.github.io/openai-agents-js/)
- [Agents SDK guardrails](https://openai.github.io/openai-agents-js/guides/guardrails/)
- [Agents SDK human-in-the-loop approvals](https://openai.github.io/openai-agents-js/guides/human-in-the-loop/)
- [Agents SDK tools](https://openai.github.io/openai-agents-js/guides/tools/)
- [Agents SDK MCP integration](https://openai.github.io/openai-agents-js/guides/mcp/)
- [Agents SDK supported runtimes, including Bun](https://openai.github.io/openai-agents-js/guides/troubleshooting/)
- [Codex hooks](https://learn.chatgpt.com/docs/hooks)
- [Codex agent approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security)
- [Codex sandboxing](https://learn.chatgpt.com/docs/sandboxing)
- [Codex MCP](https://learn.chatgpt.com/docs/extend/mcp)

</details>

<details>
<summary><strong>Bun, web, and user interface</strong></summary>

- [Bun documentation](https://bun.sh/docs)
- [Bun workspaces](https://bun.sh/docs/pm/workspaces)
- [Bun SQLite](https://bun.sh/docs/runtime/sqlite)
- [Bun test runner](https://bun.sh/docs/test)
- [Bun Docker installation](https://bun.sh/docs/installation)
- [Next.js documentation](https://nextjs.org/docs)
- [React documentation](https://react.dev/)
- [Tailwind CSS documentation](https://tailwindcss.com/docs)
- [shadcn/ui documentation](https://ui.shadcn.com/docs)
- [Zod documentation](https://zod.dev/)

</details>

<details>
<summary><strong>Vercel and cloud storage</strong></summary>

- [Vercel Next.js deployment](https://vercel.com/docs/frameworks/full-stack/nextjs)
- [Vercel Functions](https://vercel.com/docs/functions)
- [Vercel Bun runtime](https://vercel.com/docs/functions/runtimes/bun)
- [Vercel Function runtimes and filesystem behavior](https://vercel.com/docs/functions/runtimes)
- [Vercel MCP deployment](https://vercel.com/docs/mcp/deploy-mcp-servers-to-vercel)
- [Vercel MCP with Next.js using `mcp-handler`](https://vercel.com/templates/next.js/model-context-protocol-mcp-with-next-js)
- [Vercel database marketplace](https://vercel.com/marketplace/category/database)
- [Neon serverless Postgres documentation](https://neon.com/docs/serverless/serverless-driver)
- [Drizzle ORM documentation](https://orm.drizzle.team/docs/overview)

</details>

<details>
<summary><strong>Tool protocol, policy, and cryptography</strong></summary>

- [MCP TypeScript SDK v1](https://ts.sdk.modelcontextprotocol.io/)
- [MCP server transports](https://ts.sdk.modelcontextprotocol.io/server)
- [`jose` signing and encryption library](https://github.com/panva/jose)
- [Cedar policy language](https://docs.cedarpolicy.com/)
- [Open Policy Agent](https://www.openpolicyagent.org/docs)

</details>

<details>
<summary><strong>Stripe sandbox payments</strong></summary>

- [Stripe testing and sandboxes](https://docs.stripe.com/testing)
- [Stripe API keys and sandbox versus live mode](https://docs.stripe.com/keys)
- [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests)
- [Stripe webhooks](https://docs.stripe.com/webhooks)
- [Stripe Node.js SDK](https://github.com/stripe/stripe-node)
- [Stripe on the Vercel Marketplace](https://vercel.com/marketplace/stripe)

</details>

<details>
<summary><strong>Additional real test providers</strong></summary>

- [Alpaca paper trading](https://docs.alpaca.markets/us/docs/paper-trading)
- [Alpaca order workflow](https://docs.alpaca.markets/us/docs/working-with-orders)
- [Amadeus flight API workflow](https://developers.amadeus.com/self-service/apis-docs/guides/developer-guides/resources/flights/)
- [Amadeus test data and limitations](https://developers.amadeus.com/self-service/apis-docs/guides/developer-guides/test-data/)
- [Plaid Sandbox overview](https://plaid.com/docs/sandbox/)
- [Plaid Transfer Sandbox](https://plaid.com/docs/transfer/sandbox/)
- [Plaid transfer creation flow](https://plaid.com/docs/transfer/creating-transfers/)

</details>

<details>
<summary><strong>Docker and delivery</strong></summary>

- [Docker Desktop WSL 2 backend](https://docs.docker.com/desktop/features/wsl/)
- [Docker Desktop WSL 2 best practices](https://docs.docker.com/desktop/features/wsl/best-practices/)
- [Docker Compose](https://docs.docker.com/compose/)
- [Hostinger VPS documentation](https://www.hostinger.com/support/vps/)
- [n8n self-hosting and workflow documentation](https://docs.n8n.io/)
- [n8n security audit](https://docs.n8n.io/hosting/securing/security-audit/)
- [GitHub Container Registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)
- [GitHub Actions](https://docs.github.com/en/actions)
- [`oven-sh/setup-bun` for GitHub Actions](https://github.com/oven-sh/setup-bun)

</details>

<details>
<summary><strong>Guardrail systems evaluated</strong></summary>

These systems informed the architecture but are not proposed as core v1 dependencies.

- [NVIDIA NeMo Guardrails rail types](https://docs.nvidia.com/nemo/guardrails/latest/about-nemo-guardrails-library/rail-types)
- [Meta LlamaFirewall](https://meta-llama.github.io/PurpleLlama/LlamaFirewall/docs/documentation/about-llamafirewall)
- [LangChain JavaScript custom middleware](https://docs.langchain.com/oss/javascript/langchain/middleware/custom)
- [Guardrails AI](https://github.com/guardrails-ai/guardrails)

</details>

## Project identity

| | |
| --- | --- |
| **Product** | TaskFence Ai |
| **Protocol** | TaskFence Protocol |
| **Abbreviation** | TFA |
| **Domain** | [TaskFence.me](https://taskfence.me) |
| **Repository** | [`bytewizard42i/TaskFence_Ai`](https://github.com/bytewizard42i/TaskFence_Ai) |
| **Canonical local repository** | `/home/js/DIDzMonolith/taskFence_Ai` |
| **Tagline** | Give Ai power, without giving it free rein. |
| **Product line** | Help, always within bounds. |

## License

Copyright 2026 John and EnterpriseZK Labs.

Licensed under the [Apache License 2.0](LICENSE). The repository is private while the initial product is written and is intended for public release soon.

<p align="center">
  <img src="media/taskfence-social-card.png" alt="TaskFence Ai social campaign card" width="100%" />
</p>

<p align="center">
  <strong>TaskFence Ai</strong><br />
  Help, always within bounds.<br />
  <a href="https://taskfence.me">TaskFence.me</a>
</p>
