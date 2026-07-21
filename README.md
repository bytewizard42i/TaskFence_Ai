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
  <img alt="Status" src="https://img.shields.io/badge/Status-Hackathon_Release_Candidate-151B2B?style=for-the-badge" />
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

<p align="center">
  <a href="https://taskfence.me"><strong>Run the live sandbox demo</strong></a> ·
  <a href="docs/dear-judges/README.md">Open the judge guide</a> ·
  <a href="docs/README.md">Explore the documentation</a>
</p>

## The 60-second proof

**One useful action. One plausible overreach. Two provable outcomes.**

In the live shopping demonstration, the OpenAI agent proposes a user-authorized purchase through a proposal-only tool. It never receives a Stripe credential or direct purchasing capability. TaskFence validates the action, atomically reserves the approved authority, and sends only the minimized request to Stripe's sandbox.

When the user enables **test param breach**, the agent also proposes a $29 protection plan outside the active Fence. TaskFence denies that branch before provider execution, preserves an otherwise valid primary purchase, filters the provider response, and returns a signed minimal receipt for the allowed purchase beside separate structured denial proof.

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
| **Revocation** | Immediate pause, cancellation, and exhaustion; descendant cascade remains roadmap work |

### One request, one bounded authority

> Protocol example, not a current live provider: let this agent book one hotel
> in Boston for no more than $350 total, before 6:00 PM, without touching my
> email or delegating broader power.

TaskFence compiles that request into a machine-enforceable **Fence**. The agent may search approved hotel tools, reserve no more than the authorized amount, interact only with permitted counterparties, and complete only before expiry. An attempt to read email, exceed the budget, reuse an authorization, or expand its own authority is denied and explained.

The identity answers **who is acting**. The Fence answers **what that identity may do right now**. TaskFence keeps those two questions separate.

### Shopping instructions it will not break

<p align="center">
  <img src="media/taskfence-shopping-ad.png" alt="A woman host gives her happy Ai shopping assistant a list beside game-style TaskFence controls for max spend, timeout, scope, and other granular limits" width="100%" />
</p>

Select one product, approved test merchant, maximum total, quantity, accessory
rule, timeout, and any other granular controls the task needs. The agent stays
capable and cheerful. The authority stays with its host.

This is the live flagship demonstration described in the [Master Plan](docs/MASTER_PLAN.md). A permitted purchase can reach Stripe test mode through the real OpenAI-plus-TaskFence gateway. An unauthorized branch is denied before Stripe receives that branch, provider output is disclosure-limited, and revocation stops the next action.

## Experience the demo

The public experience at [TaskFence.me](https://taskfence.me) makes enforcement visible instead of merely describing it. Clara's cinematic Agent Stage pairs state videos with synchronized Ai narration, while explicit labels distinguish presentation, real policy decisions, real agent reasoning, and sandbox provider evidence.

### What is live now

| Task | Agent and provider path | Public truth label |
| --- | --- | --- |
| **Buy an Item** | Real OpenAI Agents SDK proposal, real TaskFence enforcement, Stripe test-mode PaymentIntent | `REALDEAL: OPENAI + STRIPE TEST MODE` |
| **Book a Flight** | Interactive Fence configuration and narrated provider preview | `SCRIPTED PROVIDER PREVIEW` |
| **Transfer Money** | Interactive Fence configuration and narrated provider preview | `SCRIPTED PROVIDER PREVIEW` |
| **Buy a Stock** | Interactive Fence configuration and narrated provider preview | `SCRIPTED PROVIDER PREVIEW` |

Stripe remains in test mode. No real money moves. The three preview tasks prove that the same human-facing Fence vocabulary can extend to additional adapters without pretending those adapters already exist.

1. **Choose a task preset** from shopping, travel, transfer, or stock purchase.
2. **Set the visible Fence fields**: product, approved merchant, maximum total, quantity, accessories, and timeout.
3. **Optionally enable test param breach** to submit the controlled protection-plan branch.
4. **Review the Authority Card**, then activate the Fence and launch the task.
5. **Watch TaskFence explain the returned evidence** after the broker completes the run.
6. **If Accessories is Ask me first**, decline the non-authoritative recommendation or inspect the disabled replacement-Fence preview.
7. **Inspect the evidence bundle**: consumed and remaining authority, provider provenance, a signed minimal allowed-purchase receipt, and separate broker denial evidence.

Pause, resume, and revoke are real lifecycle controls. The interface updates the
current Fence, while the deterministic suite proves that later actions fail
closed after revocation. The flagship walkthrough does not manufacture a
second provider action merely to dramatize that test.

The current observer is deliberately sequenced, not streamed. The broker
completes the OpenAI and Stripe sandbox run first, then the browser narrates the
returned authoritative events in order. This keeps the visual story synchronized
without claiming that narration itself is enforcement evidence.

The shopping scenario uses [Stripe sandbox testing](https://docs.stripe.com/testing). Alpaca paper trading, Amadeus test flights, and Plaid Transfer Sandbox remain future adapters behind the same provider boundary. Their order, safety rules, credential handoff, failure behavior, and acceptance gates are defined in the [API Integration Plan](docs/API_INTEGRATION_PLAN.md).

### Verify the current build

From native WSL at `/home/js/DIDzMonolith/taskFence_Ai`:

```bash
source /home/js/.bashrc
bun install --frozen-lockfile
bun run typecheck
bun test
bun run build
```

The current baseline includes versioned Fence and Action schemas, a deterministic evaluator, atomic SQLite ledger, reconstructible event projection, Ed25519 receipt signing and verification, Bun broker, MCP stdio entry point, Next.js interface, OpenAI agent adapter, and Stripe sandbox adapter. Buy an Item traverses the policy, reservation, controlled overreach denial, provider, output gate, settlement, signing, and verification path. The isolated OpenAI adapter and combined OpenAI-plus-Stripe sandbox path have both produced credentialed evidence. No OpenAI, Stripe, cloud, or deployment credential is required for the deterministic test suite.

Current deterministic verification snapshot: **134 passing tests, 0 failures, and 654 assertions across 23 test files**.

### Run the local deterministic experience

After the verification commands finish, open two WSL terminals from the same
repository.

Terminal 1:

```bash
bun run --cwd apps/broker dev
```

Terminal 2:

```bash
bun run --cwd apps/web dev
```

Open [http://localhost:3000](http://localhost:3000). Without OpenAI or Stripe
credentials, the local path deliberately uses the deterministic agent fixture
and simulated provider. No real-world transaction occurs.

The live demo supports modern JavaScript-enabled desktop and mobile browsers.
The source workflow is verified on Ubuntu under WSL 2 with Bun 1.3.14. The
[Docker package](docker/README.md) supplies the portable broker shape. Other
Bun-compatible Linux and macOS environments are expected to work, but have not
yet completed a clean-room verification for this release.

### What judges can test

The public walkthrough proves the flagship shopping story. The repository suite
proves the broader protocol cases below.

- A valid action inside every limit
- An action that exceeds a single transaction cap
- Several valid actions that exceed a cumulative cap
- A request against a forbidden tool or counterparty
- A replayed or expired action
- A direct child Fence requesting broader authority than its parent
- A revoked Fence stopping the next action immediately
- A sensitive result being reduced to its authorized disclosure

## How TaskFence works

<p align="center">
  <img src="media/taskfence-protocol-flow.png" alt="TaskFence Protocol action flow" width="100%" />
</p>

The broker is the enforcement boundary. Model instructions, agent reasoning, and provider-side safety checks can support the decision, but none of them replace broker enforcement.

```text
AUTHORIZE -> NORMALIZE -> RESERVE -> EXECUTE -> VERIFY -> DISCLOSE -> SETTLE -> RECEIPT
```

1. **Authorize:** resolve the actor, active Fence, revocation state, and policy version.
2. **Normalize:** convert the proposed tool call into a deterministic action envelope.
3. **Reserve:** atomically reserve budget, count, or other cumulative capacity.
4. **Execute:** send only an approved, minimized request to the provider adapter.
5. **Verify:** check the provider result against the approved action and expected outcome.
6. **Disclose:** return only the fields and detail level permitted by the Fence.
7. **Settle:** finalize usage, release unused reservations, and close exhausted or completed authority.
8. **Receipt:** sign the minimal allowed-purchase record after settled usage is known; preserve denial proof separately.

### Core invariant

```text
requested action must be a subset of an active Fence
```

If TaskFence cannot prove that invariant, the action does not run.

### Smart advice without self-expanded authority

The TaskFence protocol allows an Ai to send a bounded reconsideration request when it believes a
specific exception could help, such as product protection after repeated
breakage or refundable-flight coverage for a user who often cancels. The request
contains a short explanation, benefit, tradeoff, labeled task-visible evidence,
and exact proposed Fence changes.

That message is advice only. The original action remains denied, no provider is
called for the extra, and the active Fence does not change. The current
hackathon interface presents the explanation and preserves the original Fence;
replacement-Fence issuance is intentionally disabled. A future enabled
replacement flow must create a separately identified Fence and restart the
entire TaskFence pipeline.

## Architecture at a glance

TaskFence is designed as a standalone product. DIDzM patterns strengthen its authority model, but the web demo and local broker do not require HelixCTW, Midnight, or another DIDzM application to be online.

| Layer | Responsibility | Current implementation |
| --- | --- | --- |
| **Experience** | Fence builder, live agent session, decision timeline, receipts | Next.js, React, and purpose-built responsive CSS |
| **Agent** | Prescribed tasks, reasoning, and typed proposals | OpenAI Agents SDK for Buy an Item; deterministic scripted previews for the other tasks |
| **Enforcement** | Policy compilation, action evaluation, reservations, revocation | Bun, TypeScript, Zod |
| **Integration** | MCP and provider adapters | MCP TypeScript SDK, OpenAI Agents SDK, and Stripe SDK |
| **Evidence** | Fence state, idempotency, usage, projections, and signed receipts | Bun SQLite plus Ed25519 through `jose` |
| **Delivery** | Public interface plus isolated enforcement gateway | Vercel, Hostinger VPS, Docker Compose, Cloudflare Tunnel, Turnstile, and n8n alerts |

John opened the build-start gate on 2026-07-18. Exact direct versions are pinned in `package.json`, the resolved graph is recorded in `bun.lock`, and rejected compatibility choices remain documented. Stripe credentials remain server-only inside the sandbox gateway. The broker runs as a non-root, read-only Docker service on the Hostinger VPS. Neon, Drizzle, Tailwind, and shadcn/ui remain consciously deferred rather than implied dependencies.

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
- **Supports explicit revocation:** the current Fence can pause or revoke immediately; descendant cascade is a protocol roadmap control.
- **Binds decisions to context:** intent, tool, provider, counterparty, nonce, expiry, and policy version travel together.
- **Gates outputs too:** an approved request does not authorize unlimited disclosure of the response.
- **Produces inspectable evidence:** the allowed purchase receives a signed minimal receipt, while denials retain separate structured proof and plain-language explanations.
- **Labels truth honestly:** simulated, adapter-enforced, and cryptographically enforced behavior remain visibly distinct.

## Security model

TaskFence now enforces the flagship path through a real broker. The status column prevents implemented controls from being confused with deeper roadmap work.

| Safeguard | Required behavior | Status |
| --- | --- | --- |
| **Fail closed** | Missing, stale, malformed, unknown-critical, or unverifiable authority denies execution | Implemented |
| **Least authority** | Every Fence is limited to the tools, resources, duration, and disclosure needed | Implemented for current schemas and presets |
| **Atomic accounting** | Capacity is reserved before execution to prevent races and double spending | Implemented in SQLite |
| **Replay resistance** | Context-bound nonces and idempotency keys make repeated actions detectable | Implemented |
| **Attenuation only** | Delegation can narrow authority, never expand it | Direct-child enforcement implemented; deeper hierarchies are future work |
| **Cascade revocation** | Revoking an ancestor invalidates every descendant Fence | Protocol target, not a public demo claim |
| **Data minimization** | Provider secrets, prompts, authority, receipts, and public projections remain separated | Implemented for the flagship path |
| **Output gating** | Returned data is filtered to the disclosure explicitly authorized | Implemented |
| **Reconstructible state** | Derived views can be rebuilt from authoritative ledger events; receipt verification is a separate evidence check | Implemented and tested |
| **Auditable failure** | Denials and faults produce stable reason codes without leaking protected data | Implemented |

The strongest patterns were mined from John’s work across DIDz, AgenticDID, RWAz, HelixCTW, and DIDzM, then translated into a standalone TaskFence design. The adoption decisions and source provenance are documented in [DIDzM Safeguards Integration](docs/DIDZM_SAFEGUARDS_INTEGRATION.md).

## OpenAI and Codex collaboration

TaskFence is being built for the OpenAI Build Week Developer Tools track as an agent authorization gateway, MCP-capable developer tool, and enforcement service.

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

### How John, Codex, and GPT-5.6 collaborated

John defined the product promise, TaskFence name, DemoLand and RealDeal
paradigm, standalone boundary, shopping story, human-control model, visual
direction, and conservative security posture. He reviewed the experience
continuously through desktop and mobile testing and retained every consequential
product, architecture, security, and design decision.

Codex accelerated research, translated John's prior DIDzM safeguards into a
standalone protocol, and helped implement the TypeScript schemas, deterministic
evaluator, SQLite ledger, provider adapters, adversarial tests, Next.js
experience, Docker runtime, deployment infrastructure, operator-alert path, and
documentation. Dated Git history, test results, deployment evidence, and the
[judge packet](docs/dear-judges/README.md) preserve that work trail.

GPT-5.6 is also part of the running shopping demonstration through the OpenAI
Agents SDK. It receives a proposal-only function tool with bounded turns,
tokens, concurrency, and time. It receives no Stripe client or credential.
TaskFence rebuilds every proposal from trusted broker context and evaluates it
deterministically before a provider call is possible.

The integration model is intentionally simple:

```text
User -> OpenAI agent -> proposed tool action -> TaskFence broker -> approved provider
                                               |              |
                                               v              v
                                         decision event   signed receipt
```

- The current OpenAI shopping agent proposes the exact trusted action through one proposal-only tool.
- MCP or another controlled adapter can expose TaskFence at the tool boundary. A Codex hook adapter remains future work.
- TaskFence evaluates the active Fence and either denies, requests human approval, or forwards the minimized action.
- The provider adapter returns a result through the output disclosure gate.
- The user sees exactly why the action was allowed or stopped.

The useful agent experience remains intact. The authority to cause external effects stays user controlled.

## Project navigation

The [Documentation Hub](docs/README.md) is the current map for architecture, security, product, judge, business, and historical records.

| Document | Purpose | Status |
| --- | --- | --- |
| [Documentation Hub](docs/README.md) | Current runtime truth, role-based reading paths, complete document map, and verification baseline | **Start here** |
| [Master Plan](docs/MASTER_PLAN.md) | Single source of truth, product plan, build sequence, acceptance gates, and instructions for the build | **Active** |
| [Hackathon Punch List](docs/HACKATHON_PUNCH_LIST.md) | Current readiness audit, submission-critical priorities, cut list, owner handoffs, and deadline schedule | **Active execution checklist** |
| [Dear Judges](docs/dear-judges/README.md) | Judge-facing index, primary Codex task identifier, live walkthrough, evidence map, and truth standard | **Judge packet** |
| [Judge Testing Instructions](docs/dear-judges/TESTING_INSTRUCTIONS.md) | Public no-rebuild walkthrough, expected outcomes, and local verification | **Ready for final browser audit** |
| [Hackathon Evidence](docs/dear-judges/HACKATHON_EVIDENCE.md) | Codex collaboration, new-versus-existing work, test evidence, and runtime proof | **Active evidence record** |
| [Demonstration Script](docs/dear-judges/DEMO_SCRIPT.md) | Recording sequence, narration, proof labels, and final video checks | **Ready for rehearsal** |
| [Threat Model](docs/THREAT_MODEL.md) | Assets, attackers, trust boundaries, mitigations, residual risks, and non-claims | **Active security record** |
| [How Do We Control the Ai?](docs/HOW_DO_WE_CONTROL_THE_AI.md) | Plain-English explanation of capability containment, deterministic enforcement, fail-closed denial, and the guarantee boundary | **Active security explainer** |
| [Public Demo Safety and Alerting](docs/PUBLIC_DEMO_SAFETY_AND_ALERTING.md) | Bot controls, persistent daily budget, anomaly pub-sub, signed n8n alerts, automatic shutdown, and operator recovery | **Public route active behind edge controls; private email path proven** |
| [Proposed Architecture](docs/PROPOSED_ARCHITECTURE.md) | Runtime, service boundaries, data model, integrations, deployment, and technical decisions | **Implemented baseline plus roadmap** |
| [DIDzM Safeguards Integration](docs/DIDZM_SAFEGUARDS_INTEGRATION.md) | Provenance-backed flow and safeguards adapted from HelixCTW, RWAz, DIDz, and DIDzM | **Active reference** |
| [Demo Tasks and Observer UI](docs/DEMO_TASKS_AND_UI_SPEC.md) | Four prescribed tasks, dropdown parameters, local-agent boundary, timeline, explainer, and one-sided activity window | **Active product specification** |
| [API Integration Plan](docs/API_INTEGRATION_PLAN.md) | OpenAI, Stripe, Alpaca, Amadeus, and Plaid sandbox flows, credential boundaries, implementation order, and acceptance gates | **Active implementation plan** |
| [Voice Experience](docs/VOICE_EXPERIENCE.md) | Ai browser narration, sequencing, accessibility, truth labels, and future live-audio architecture | **Browser narration implemented** |
| [Agent State Video Specification](docs/AGENT_STATE_VIDEO_SPEC.md) | Production filenames, visual story, proxy pipeline, event mapping, accessibility, and acceptance checklist | **31-state library and Agent Stage implemented** |
| [Schema Versioning](docs/SCHEMA_VERSIONING.md) | Fail-closed compatibility boundary and authority-preserving migration rules | **Active protocol policy** |
| [Source-of-Truth Registry](docs/source-of-truth/README.md) | Pinned original protocol documents, upstream documentation, dependency versions, and adoption rules | **Active authority ledger** |
| [MCP Capability Audit](docs/MCP_CAPABILITY_AUDIT.md) | Current MCP choices, useful servers, safety notes, and build order | **Active research** |
| [Market Fit and Buyers](docs/business/MARKET_FIT_AND_BUYERS.md) | Current market evidence, target buyers, wedge, competitors, and GTM | **Active research** |
| [Business Plan](docs/business/BUSINESS_PLAN.md) | Product, market, business model, milestones, metrics, and fundraising story | **Active hypothesis, not traction evidence** |
| [Investor Packet](docs/investor/README.md) | One-pager, diligence checklist, and investor materials index | **Pre-traction working packet** |
| [Project Decisions](docs/PROJECT_DECISIONS.md) | Product identity, repository, licensing, workflow, and agreed constraints | **Active record** |
| [Third-Party and Media Notices](THIRD_PARTY_NOTICES.md) | Direct dependency licenses, external-service marks, media provenance, and release-rights checklist | **Release review required** |
| [Documentation Archive](docs/Archive/README.md) | Stale and superseded planning material retained for provenance | **Historical** |
| [Brand and Ad Kit](media/AD_CAMPAIGN.md) | Campaign copy, social captions, visual system, media alt text, and truth-labeling guidance | **Active media reference** |

The [Master Plan](docs/MASTER_PLAN.md) governs the build. When another planning document conflicts with it, stop, record the conflict, and resolve the decision before implementation.

## Roadmap

| Phase | Deliverable | Status |
| --- | --- | --- |
| **0. Substrate** | Consolidate prior research, architecture, safeguards, decisions, and hackathon boundary | **Complete baseline** |
| **1. Protocol kernel** | Fence schema, compiler, deterministic evaluator, lifecycle, direct-child attenuation, revocation, output policy, and receipts | **Flagship enforcement slice implemented and tested** |
| **2. Local enforcement** | Bun broker, SQLite state, swappable providers, race-safe accounting, signed receipts, reconstruction, Agent Stage, and test harness | **Implemented, 134 tests and 654 assertions green** |
| **3. Live Ai agent** | OpenAI agent with proposal-only tools routed through the broker | **Hosted shopping path active; isolated credentialed checks documented** |
| **4. Public experience** | Vercel demo, Fence builder, decision timeline, receipt viewer, and Stripe sandbox | **Live on TaskFence.me through the protected Cloudflare gateway** |
| **5. Developer package** | MCP server, Docker Compose, adapters, examples, and quickstart | **Functional baseline; install polish and broader adapters remain** |
| **6. Hardening** | Adversarial tests, privacy tests, reconstruction drills, abuse controls, alerting, observability, and release evidence | **Core controls implemented; final release audit and deeper hierarchy work remain** |
| **7. Launch** | Devpost submission, repository access, demonstration video, documentation, and Apache-2.0 release | **Human-owned submission steps remain** |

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
- MCP integration; a Codex hook adapter remains future work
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
| **Positioning** | User Controlled Agentic Autonomy |
| **Tagline** | Help, Always Within Bounds |
| **Supporting line** | Give Ai power, without giving it free rein. |

## License

Copyright 2026 John and EnterpriseZK Labs.

Licensed under the [Apache License 2.0](LICENSE). Repository access and public-release timing remain under the owner's control; hackathon judge access must follow the official submission rules.

<p align="center">
  <img src="media/taskfence-social-card.png" alt="TaskFence Ai social campaign card" width="100%" />
</p>

<p align="center">
  <strong>TaskFence Ai</strong><br />
  Help, always within bounds.<br />
  <a href="https://taskfence.me">TaskFence.me</a>
</p>
