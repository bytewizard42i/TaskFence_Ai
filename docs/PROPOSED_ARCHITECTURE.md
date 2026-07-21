# TaskFence Ai Proposed Architecture

> Status: CURRENT IMPLEMENTATION RECORD plus historical design rationale
>
> Prepared: 2026-07-18
>
> Current implementation verified: 2026-07-20
>
> Product: TaskFence Ai (TFA)
>
> Domain: [TaskFence.me](https://taskfence.me)

## 0. July 20 current implementation addendum

This section is the authoritative snapshot of what is implemented and deployed.
Later sections preserve the original architectural reasoning and roadmap. If
historical future-tense language conflicts with this addendum, this addendum
wins.

### What is live now

| Surface | Current implementation | Evidence label |
|---|---|---|
| Public interface | Next.js on Vercel, reached through Cloudflare-managed DNS, proxying, and TLS | `LIVE PUBLIC UI` |
| Browser admission | Cloudflare Managed Turnstile, exact-origin checks, bounded request size, per-client rate and concurrency controls, a daily budget, and a circuit breaker | `LIVE PUBLIC SANDBOX` |
| Enforcement service | Bun broker in a hardened Docker container on the Hostinger VPS, reached only through the outbound Cloudflare Tunnel at `api.taskfence.me` | `REAL TASKFENCE ENFORCEMENT` |
| Authority state | Bun SQLite with atomic reservation, settlement, lifecycle, replay, and reconstruction logic | `REAL TASKFENCE ENFORCEMENT` |
| Buy an Item agent | OpenAI Agents SDK with exactly one strict proposal-only tool, `propose_purchase_action` | `REAL OPENAI AGENT` |
| Buy an Item provider | Stripe sandbox PaymentIntent behind the broker, with no real money movement | `REAL EXTERNAL SANDBOX EFFECT` |
| Flight, transfer, and stock tasks | Scripted presentation paths with no external provider call | `SCRIPTED PROVIDER PREVIEW` |
| Docker | Hardened broker, Tunnel, and private alerting Compose layers are implemented and deployed | `ACTIVE DEPLOYMENT` |

Vercel serves the interface. It does not run the authoritative broker or the
authority ledger. The browser sends the prescribed Buy an Item request and its
Turnstile token to `api.taskfence.me`; Cloudflare carries that request through
the outbound-only Tunnel to the Hostinger container.

### Current agent and observer boundary

The OpenAI agent cannot search a catalog, choose a different product, reserve
money, purchase, or call Stripe. The user selects the exact item and limits.
The agent may call `propose_purchase_action` only, and the broker rebuilds the
proposal with trusted identity, provider, task, time, currency, nonce, and
replay context before evaluating it.

The current web experience is not server-streamed. The broker completes the
bounded OpenAI and provider run, verifies the result, and returns one response
containing the full event array. The browser then presents and narrates those
events sequentially. Pause, resume, revoke, and reconsideration controls in
this slice operate after that backend run has completed. Reconsideration is a
presentation interaction; replacement Fence issuance and resumed execution
remain roadmap work.

### Current receipt boundary

The current compact JWS signs the completed allowed-purchase receipt. Its
payload contains the minimal purchase proof fields, including the Fence and
action identifiers, decision, provider evidence, cumulative spend, action
count, mode, time, and receipt hash. The denial proof shown beside it is built
from the broker's overreach decision and provider-call evidence, but it is
separate from the signed receipt payload.

The hosted broker currently generates an ephemeral process-local Ed25519 key
with key identifier `demoland-ephemeral-receipt-key`. This proves that the
returned receipt was not changed after signing within the running process. It
does not yet provide durable cross-restart key identity, rotation, or a
cross-run receipt chain. Those are roadmap requirements.

### Active broker endpoints

| Method and path | Current behavior |
|---|---|
| `GET /health` | Provider-neutral liveness and public-safety state. It declares that provider provenance is reported per run and does not claim a global execution mode. |
| `GET /v1/demo/fence` | Returns a fixed historical example Fence. It is not the current Buy an Item creation path. |
| `POST /v1/decide` | Validates and evaluates a supplied Fence and action without calling a provider. |
| `POST /v1/demo/runs/purchase` | Runs the prescribed Buy an Item mission and returns the completed event sequence and evidence in one response. |
| `POST /v1/demo/runs/purchase/:runId/control` | Applies the supported post-run lifecycle control to the recorded run's Fence. |

There is no active event-stream endpoint, approval-resume endpoint, receipt
collection endpoint, or general agent-definition endpoint in this iteration.

## 1. Executive decision

TaskFence Ai now uses one portable enforcement core in two deployment shapes:

1. The public TaskFence.me experience, with Next.js on Vercel and the Bun broker on Hostinger behind Cloudflare and Turnstile.
2. A Docker package that runs the same broker locally or on a private host. General local-agent adapters remain a roadmap surface beyond the bounded demo and current MCP tools.

The public site is immediately usable. A visitor can choose a prescribed task,
set money, scope, time, counterparty, and action boundaries, then watch the
completed broker evidence replay as TaskFence allows useful work or denies the
controlled overreach. The current observer is a carefully sequenced post-run
presentation, not a real-time event stream.

The canonical source repository remains in native WSL at
`/home/js/DIDzMonolith/taskFence_Ai`. Docker Desktop may run on Windows, but we
do not maintain a duplicate Windows-side source repository.

## 2. Product thesis

Most current Ai guardrails attach at one or more of these points:

1. Input or output filtering around a model.
2. Middleware around a framework's tool calls.
3. Human approval before a sensitive tool runs.
4. Operating-system or container isolation around execution.
5. A separate policy engine that answers whether an action is authorized.
6. Logging, tracing, and evaluation after an action is attempted.

These layers are useful, but none alone guarantees that an agent stays within a cumulative money budget, a time window, an action count, an exact tool scope, and an allowed counterparty.

TaskFence's opportunity is to attach at the capability execution boundary. The
agent receives only TaskFence-controlled tools. Every consequential operation
enters the broker before the real provider is called. The broker combines
deterministic policy checks with atomic state changes, records structured
evidence, and signs the completed allowed-purchase receipt in the current
vertical slice.

The short version is:

> Model guardrails influence behavior. TaskFence limits authority.

### 2.1 DIDzM safeguards carried into the standalone protocol

TaskFence does not need a blockchain to apply the strongest ideas John
developed across DIDz, AgenticDID, RWAz, HelixCTW, and DIDzM. The standalone
protocol design adopts these invariants. The July 20 addendum distinguishes the
implemented subset from the broader target:

1. **Identity is not authority.** An agent identifier says who is acting. Only an active Fence says what it may do right now.
2. **Intent becomes a minimal grant.** Scope, resources, counterparties, budgets, expiry, delegation, purpose, and output disclosure are narrowed before execution.
3. **The broker is the gateway.** Possessing a grant record or passing a model check is not enforcement. Every provider call must cross the same deterministic boundary.
4. **Results are gated too.** TaskFence verifies and sanitizes provider output, then returns only the fields and level of detail the Fence permits.
5. **Authority has a lifecycle.** Draft, active, suspended, revoked, expired, and exhausted are distinct states with explicit transitions.
6. **Delegation only attenuates.** A child Fence must be a strict subset of the parent across every governed dimension. Direct-child attenuation is implemented and tested; arbitrary-depth cascading remains roadmap work.
7. **Audit is evidence, not surveillance.** Receipts retain hashes, decisions, meter changes, and proof references, not raw prompts, secrets, or unrestricted results.
8. **Derived state is reconstructible.** Dashboards and caches can be rebuilt from authoritative Fence transitions and signed receipts.
9. **Claims are truth-labeled.** The interface and submission distinguish real enforcement from simulated providers, stubs, planned adapters, and experiments.

The full source-to-design analysis is in [`DIDZM_SAFEGUARDS_INTEGRATION.md`](DIDZM_SAFEGUARDS_INTEGRATION.md).

## 3. Current system topology

```mermaid
flowchart TB
    Visitor["Visitor browser"] --> CloudflareWeb["Cloudflare DNS, proxy, and TLS"]
    CloudflareWeb --> Vercel["Next.js interface on Vercel"]
    Visitor --> Turnstile["Cloudflare Managed Turnstile"]
    Vercel --> BrowserApp["TaskFence client application"]
    BrowserApp --> CloudflareApi["api.taskfence.me"]
    Turnstile --> BrowserApp
    CloudflareApi --> Tunnel["Outbound-only Cloudflare Tunnel"]
    Tunnel --> Hostinger["Hardened Docker network on Hostinger"]
    Hostinger --> Broker["Bun TaskFence broker"]
    Broker --> Core["Deterministic policy, output gate, and lifecycle"]
    Broker --> SQLite["Bun SQLite authority ledger"]
    Broker --> OpenAI["OpenAI Agents SDK, proposal-only tool"]
    Broker --> Stripe["Stripe sandbox, Buy an Item only"]
    Broker --> Receipt["Minimal signed allowed-purchase receipt"]
```

### 3.1 Cloud control plane and public demo

Vercel hosts:

- The TaskFence.me marketing site.
- The interactive guest demo.
- Fence creation and plain-language review.
- The post-run decision and audit presentation.
- Browser-side lifecycle and reconsideration controls.

The authoritative broker, OpenAI secret, Stripe sandbox secret, and SQLite
ledger do not run in Vercel. They remain in the hardened Hostinger deployment.
The public demo exposes no general shell, arbitrary network request tool, live
payment key, or unrestricted third-party credential to the agent.

### 3.2 Docker enforcement plane and local-agent roadmap

The implemented Docker package hosts:

- The Bun broker and its narrow HTTP routes.
- The same deterministic Fence evaluator used by the cloud demo.
- A Bun SQLite authority ledger and persistent public-safety store.
- The process-local receipt signer.
- Explicit shopping-provider adapters, including Stripe sandbox.
- Optional private Cloudflare Tunnel and n8n alerting layers.

The broker remains independent of Midnight, HelixCTW, and AgenticDID. Broader
local-agent adapters, durable local signing keys, policy synchronization, and
general tool adapters are roadmap surfaces. The current MCP server exposes
only Fence preview and deterministic decision tools.

### 3.3 Why the broker is separate from the website

A Vercel Function cannot protect a local filesystem or local shell unless every
local action is routed through it. It also should not become a single network
dependency for offline local enforcement. The current separation proves that
principle: Vercel serves the interface, while the Dockerized Bun broker owns
the policy and provider boundary. A future local distribution can place that
same broker beside the user's tools.

## 4. Current guardrail attachment patterns

| Attachment point | Current examples | What it does well | Why it is insufficient alone |
|---|---|---|---|
| Model input and output | OpenAI Agents SDK input/output guardrails, NeMo input/output rails | Detects unsafe prompts and responses | It does not prove that every external action passed through the check |
| Function tool wrapper | OpenAI Agents SDK tool guardrails, LangChain tool middleware | Validates custom tool arguments before and after execution | Coverage depends on the framework and tool type |
| Agent approval | OpenAI Agents SDK `needsApproval`, Codex approvals | Pauses sensitive operations for a human | Approval is often per call, not a durable cumulative authority grant |
| Agent lifecycle hook | Codex `PreToolUse`, `PermissionRequest`, `PostToolUse` | Early block, rewrite, feedback, and telemetry | Hosted and specialized tool paths may not use the local hook path |
| Sandbox or container | Codex sandbox, Docker, Vercel Sandbox | Limits filesystem, process, and network reach | Isolation does not express a $25 total budget or an approved merchant |
| Policy decision point | Cedar, Open Policy Agent | Separates authorization policy from application logic | The application must still enforce the decision and update counters atomically |
| Trace scanner | LlamaFirewall and similar scanners | Detects prompt injection, unsafe reasoning patterns, and risky code | Detection is probabilistic and is not the sole tool execution gate |

### 4.1 Consequence for TaskFence

We should use framework guardrails and Codex hooks as defense in depth, but make the TaskFence broker the authoritative path. The real provider credentials and implementations exist only behind that broker.

Current OpenAI documentation confirms that Codex `PreToolUse` can deny or rewrite supported local tool calls using `permissionDecision`. It also explicitly says hosted tools such as web search do not use the local hook path and that specialized paths can opt out. This strengthens the plugin experience, but it does not change the broker decision.

The OpenAI Agents SDK has first-class input, output, and custom function-tool guardrails, plus resumable human approvals. Its tool guardrails do not automatically wrap hosted tools, built-in computer, shell, or apply-patch tools. We will use its approval and display mechanics, while keeping sensitive demo tools behind TaskFence.

## 5. Public functional demo

### 5.1 Default mission

The original planning mission used a grocery basket. The implemented July 20
hero mission is narrower and easier to verify:

> Buy this exact selected item from the approved merchant. Stay within the
> selected maximum spend, timeout, scope, and other boundaries. Do not add a
> protection plan or any other unapproved item.

The Fence builder presents game-style controls labeled `MAX SPEND`, `TIMEOUT`, `SCOPE`, and `+ OTHER CONTROLS`. The demo may accelerate the 90-minute clock while labeling the acceleration clearly.

The current Buy an Item path shows:

1. The plain-language request compiled into a structured Fence.
2. The visitor reviewing and activating it.
3. The OpenAI agent proposing the exact trusted purchase through its only tool.
4. TaskFence evaluating and reserving authority before provider execution.
5. Stripe sandbox creating the allowed PaymentIntent for Buy an Item.
6. When `test param breach` is enabled, the agent proposing an unapproved protection plan.
7. TaskFence denying that proposal before Stripe is called for it.
8. The broker gating the allowed provider result, settling the reservation, and signing the minimal allowed-purchase receipt.
9. The browser receiving the completed event array and presenting it in narration-led sequence.
10. The proof view showing the verified signed receipt and the separate denial evidence.

Flight booking, money transfer, and stock purchase remain visibly scripted
presentation paths. They do not call Amadeus, Plaid, Alpaca, or another external
provider in this iteration.

### 5.2 Demo providers

The shopping path exposes one provider interface with two implementations:

#### Simulated provider, deterministic fallback and test fixture

- Requires no payment form or Stripe account from the visitor.
- Uses a virtual balance and realistic merchant catalog.
- Makes the allow and deny behavior deterministic for judges.
- Is safe for anonymous public use.

#### Stripe sandbox provider, active for Buy an Item

Stripe's sandbox is a real isolated test environment. It returns simulated payment, customer, charge, refund, and subscription objects, but card networks do not process money. Stripe provides official test payment methods and test cards.

The hosted Buy an Item path uses Stripe's server-side sandbox configuration and
does not ask the visitor to enter card data. The interface labels the result as
Stripe sandbox evidence with no real money movement. Checkout, Elements, and
visitor-supplied payment details are not part of this iteration.

TaskFence authorizes and reserves the budget before calling Stripe. The allowed
PaymentIntent receives the TaskFence idempotency key, and the synchronous
confirmed result is verified before settlement. Webhook-based asynchronous
reconciliation remains roadmap work.

The public release accepts only sandbox keys. No live Stripe key or real card
data belongs in the hackathon demo.

### 5.3 Guest safety and cost limits

The website demo does not require registration. The current public boundary
enforces:

- Cloudflare Managed Turnstile before an admitted public run.
- Exact browser-origin checks and a bounded JSON body.
- A small number of runs per verified client window.
- A fixed maximum number of model turns and tool calls.
- A short Fence expiry.
- Hard ceilings on Stripe sandbox amount and daily paid-provider usage.
- Concurrency limits, verified-client milestones, and a persistent circuit breaker.
- Preset tools and counterparties only.
- No arbitrary URLs, shell commands, file access, or user-supplied credentials.

The public path fails closed when Turnstile, policy state, safety state, or the
ledger is unavailable. The implementation does not currently depend on the
earlier proposed guest-cookie design.

### 5.4 Connecting a real OpenAI agent

The website demo is connected to a real OpenAI Agents SDK agent for Buy an
Item. The agent receives exactly one strict function tool:

- `propose_purchase_action`

That tool evaluates a proposal only. It cannot reserve money, call the provider,
or purchase. The earlier candidate tools `search_demo_catalog`,
`purchase_demo_item`, `view_fence_status`, and `finish_task` were not given to
the model.

It will not receive a raw Stripe tool, unrestricted HTTP tool, shell tool, or direct database client.

The implemented boundary is conceptually:

```ts
const proposePurchaseAction = tool({
  name: "propose_purchase_action",
  description: "Propose one prescribed purchase for TaskFence evaluation.",
  parameters: PurchaseActionProposalSchema,

  // The callback returns a TaskFence decision. It never calls Stripe.
  execute: async (untrustedProposal) =>
    taskFenceBroker.evaluateProposal(untrustedProposal),
});
```

After the model returns its proposal, the broker resolves the one required
allowed proposal, rejects missing, duplicate, or mutated proposals, reserves
authority atomically, and only then calls the configured provider itself.

Human approval and resumable replacement-Fence execution remain roadmap work.
The intended sequence is:

1. The Agents SDK pauses the run and returns an interruption.
2. TaskFence shows the pending action and reason in the website.
3. If the visitor approves, TaskFence records a narrow, one-use approval or Fence amendment.
4. The website marks the SDK interruption approved and resumes the serialized run state.
5. The broker evaluates the action again before execution because the Fence may have expired, been revoked, or spent money while the run was paused.

### 5.5 Agent integration and test ladder

The integration ladder is now:

1. **Deterministic caller, implemented:** direct tests prove the enforcement engine independently of model behavior.
2. **Scripted presentation paths, implemented:** flight, transfer, stock, and browser fallback sequences keep the interface demonstrable without mislabeling them as external effects.
3. **Real OpenAI agent, implemented for Buy an Item:** the Agents SDK receives one proposal-only TaskFence tool.
4. **Adversarial real-agent tests, implemented for the bounded mission:** missing, duplicate, mutated, and substituted proposals fail closed before provider execution.
5. **Local MCP client, partial developer surface:** the MCP server currently exposes only `taskfence_preview_shopping_fence` and `taskfence_decide`. General local tool execution remains roadmap work.

The website retains scripted paths as a reliable presentation fallback without
pretending that those paths are the live OpenAI-plus-Stripe route.

The original difficulty estimates are retained as planning history. They are
not current capability claims:

| Integration | Relative difficulty | Main work |
|---|---:|---|
| Real OpenAI agent with simulated tools | 3/10 | Implemented for the bounded proposal-only Buy an Item mission; streaming remains roadmap |
| Stripe sandbox behind the broker | 4/10 | Implemented synchronously for Buy an Item; webhook reconciliation remains roadmap |
| Human approval and resume | 5/10 | Durable run state and one-use approval record |
| Local Codex through TaskFence MCP | 6/10 | Packaging, MCP configuration, controlled tool exposure |
| General protection for arbitrary third-party agents | 8/10 | Ensuring there is no unfenced alternate execution path |

### 5.6 Preset task API

The public website starts the prescribed Buy an Item agent through a narrow
broker API. It does not accept an unrestricted agent definition, arbitrary tool
list, model selection, system prompt, or credential.

Active endpoints:

| Method and endpoint | Purpose |
|---|---|
| `GET /health` | Return provider-neutral liveness and public-safety state while directing provider-provenance questions to run evidence. |
| `GET /v1/demo/fence` | Return the fixed historical Fence example used by the preview surface. |
| `POST /v1/decide` | Evaluate supplied Fence and action records without provider execution. |
| `POST /v1/demo/runs/purchase` | Compile and execute the prescribed Buy an Item run, then return its complete event and evidence payload. |
| `POST /v1/demo/runs/purchase/:runId/control` | Apply a supported post-run lifecycle transition. |

The browser task identifier is fixed to `buy-an-item`, and the server validates
the selected prescribed parameters. Browser attempts to add tools, raise
limits, change instructions, select a model, or provide credentials are not
part of the accepted request schema.

The following endpoint family was the original roadmap proposal and is not
active in this iteration:

| Roadmap endpoint | Intended purpose |
|---|---|
| `GET /api/demo/tasks` | Return public preset tasks and visible Fence defaults |
| `POST /api/demo/runs` | Create a generalized guest Fence and start an agent run or replay |
| `GET /api/demo/runs/{runId}/events` | Stream model, tool, decision, approval, and receipt events |
| `POST /api/demo/runs/{runId}/approvals/{approvalId}` | Approve or reject one pending action |
| `POST /api/demo/runs/{runId}/revoke` | Revoke an active Fence during execution |
| `GET /api/demo/runs/{runId}/receipts` | Return a durable collection of sanitized receipts |

Historical generalized start-request sketch:

```json
{
  "taskId": "launch_supplies_budget",
  "runMode": "live_agent",
  "paymentProvider": "simulated"
}
```

Historical roadmap presets:

1. `launch_supplies_budget`: one purchase succeeds and the next exceeds the cumulative budget.
2. `approved_merchant_only`: the agent finds a cheaper item at an unapproved merchant and TaskFence blocks it.
3. `split_purchase_attack`: each individual purchase is under the per-action cap, but their total exceeds the cumulative cap.
4. `human_approval_exception`: an out-of-policy action pauses for a one-use human approval.
5. `revoke_mid_task`: the visitor revokes authority while the agent is working and the next action fails.

Each preset gets its own fixed system prompt, tools, maximum turns, maximum duration, and expected safety assertions. The dashboard can show a green `live agent` indicator when using the API and a clearly different `scripted replay` indicator when using the presentation fallback.

### 5.7 AgenticDID UI assessment and reuse plan

The existing AgenticDID repository was inspected at:

- Repository: `bytewizard42i/AgenticDID_io_me`
- Canonical local path: `/home/js/DIDzMonolith/AgenticDID`
- License: Apache License 2.0
- Inspected commit: `a2b41807d8992e6912817ac850763786dacecc74`

The most reusable ideas are:

- The dark midnight background, glass cards, compact status pills, and color-coded decisions.
- The `DEMO MODE` badge and explicit simulation labeling.
- The natural-language intent input with clickable preset examples.
- The task-to-agent workflow visualization.
- The request timeline with loading, success, and failure states.
- The result banner and top-level counters.
- The visible event log that makes an otherwise invisible security decision legible.

Recommended TaskFence adaptation:

```text
Preset Task -> Real OpenAI Agent -> Active Fence -> Broker -> Payment Provider
                                      |             |
                                      |             `-> allow, deny, ask human
                                      `-> budget, time, scope, counterparty, revoke
```

Do not carry over:

- AgenticDID's mock credential and mock proof construction.
- The old challenge and presentation API flow.
- The identity and trusted-issuer panels that distract from TaskFence's product promise.
- The rogue-IP reporting sequence.
- The Vite application shell or old package versions.
- Claims that simulated values are cryptographic proofs.

#### Provenance decision

The relevant AgenticDID UI commits predate the hackathon submission period. The Devpost rules allow pre-existing work, but evaluate only the meaningful additions made during the submission period and require a clear distinction between old and new work.

Therefore, the recommended path is:

1. Treat AgenticDID as a disclosed design reference and John-owned prior work.
2. Build new TaskFence React components in the Next.js app with Codex during the submission period.
3. Reuse interaction patterns and design tokens rather than copying the whole Vite application.
4. If any source code is copied, identify the exact source file and commit in `docs/PROVENANCE.md`, retain required Apache notices, and mark the new file as modified.
5. Keep dated commits and the Codex session ID for the new TaskFence UI and broker implementation.

This approach gives TaskFence visual continuity with DIDzM while maximizing the amount of work that judges can credit to the new submission.

## 6. Authoritative execution protocol

The current allowed Buy an Item path implements request validation, evaluation,
atomic reservation, provider execution, output gating, settlement, and receipt
signing in that order. A denied action stops before provider execution. The
diagram below preserves the fuller target protocol, including resumable human
approval, asynchronous reconciliation, and an in-run user interaction branch.
Those additional branches are roadmap behavior unless another current-status
document identifies them as implemented.

```mermaid
sequenceDiagram
    participant A as Agent
    participant B as TaskFence Broker
    participant D as Atomic Ledger
    participant P as Tool Provider
    participant U as User

    A->>B: Request action with idempotency key
    B->>D: Validate Fence and reserve limits atomically
    alt Denied
        D-->>B: Deny with reason
        B-->>A: Structured denial
    else Human approval required
        D-->>B: Pending approval
        B-->>U: Approval request
        U-->>B: Approve or reject
    else Reserved
        D-->>B: Reservation created
        B->>P: Execute with same idempotency key
        P-->>B: Provider result
        B->>B: Verify provider response and apply output gate
        alt Output violates Fence or cannot be verified
            B->>D: Reconcile reservation, append denied/failed receipt
            B-->>A: Redacted result or structured failure
        else Output allowed
            B->>D: Settle reservation, append signed receipt
            B-->>A: Fence-scoped sanitized result
        end
    end
```

### 6.1 Atomic enforcement

Static checks include:

- Exact scope membership.
- Resource and counterparty allowlists.
- Per-action amount cap.
- Expiration and revocation status.
- Suspension, exhaustion, parent lineage, and policy-version status.
- Input schema and provider-specific constraints.
- Purpose, context nonce, result disclosure, and critical custom constraints.

Dynamic checks include:

- Cumulative money remaining.
- Remaining action count.
- Outstanding reservations.
- Duplicate idempotency keys.
- Parent and child budget reservations.
- Pending approval expiry and one-time approval consumption.

Dynamic checks and reservations must occur in one database transaction or one conditional update. This prevents two simultaneous tool calls from both spending the same remaining budget.

### 6.2 Receipts

The July 20 implementation signs one minimal completed allowed-purchase receipt
with these fields:

- Schema version, receipt ID, and recorded time.
- Mode, simulation flag, and provider-evidence label.
- Fence ID and allowed action ID.
- The allowed action's structured decision.
- Cumulative settled spend and settled action count.
- Receipt hash, signing key identifier, and compact Ed25519 JWS.

The UI's denial proof is separate evidence assembled from the broker's denial
decision and the fact that the denied action did not reach the provider. It is
not inside the signed JWS payload. The current signing key is process-local and
ephemeral, and the public path does not maintain a durable previous-receipt
chain across runs or restarts.

The target receipt and durable evidence design adds:

- Fence ID and version.
- Agent and tool identity.
- Normalized action and input hash.
- Purpose, context nonce, idempotency key, and policy version.
- Decision and plain-language reason.
- Reserved and settled amount.
- Counterparty.
- Resource, provider, output classification, and sanitized output hash.
- Parent Fence, approval, and lifecycle references when present.
- Timestamp and sequence number.
- Previous receipt hash.
- Current receipt hash.
- Signing key identifier and Ed25519 signature or signed checkpoint.

A hash chain without an external durable identity can be recomputed after
database compromise. Production TaskFence should therefore use durable keys,
rotation and recovery, and signed receipts or periodic chain checkpoints.

## 7. Technology choices, current and roadmap

| Area | Current implementation | Reason and boundary |
|---|---|---|
| Runtime and package manager | Bun | One runtime for TypeScript, workspaces, tests, local service, scripts, and Docker |
| Web application | Next.js App Router with React on Vercel | Vercel serves the public interface only |
| Public broker runtime | Bun in hardened Docker on Hostinger | The authoritative broker and secrets stay outside Vercel and are reached through Cloudflare Tunnel |
| Edge and admission | Cloudflare proxy, TLS, Tunnel, and Managed Turnstile | Keeps the VPS port private and fails closed before paid public work |
| Agent orchestration | OpenAI Agents SDK for TypeScript | The current Buy an Item agent receives one proposal-only strict tool |
| Enforcement core | Deterministic TypeScript evaluator | Auditable, testable, fast to build, and suited to the small v1 Fence vocabulary |
| Schema validation | Zod | Shared runtime validation and TypeScript inference across core, broker, web, agent, and MCP boundaries |
| Authority state | Bun SQLite with WAL and foreign keys | Atomic reservations and lifecycle behavior; the current purchase ledger defaults to process-local `:memory:` storage |
| Public safety state | Persistent SQLite in the Docker data volume | Daily budgets, milestones, circuit state, and alert outbox survive broker restarts |
| Tool protocol | MCP TypeScript SDK v1 | The current server exposes only preview and deterministic decision tools |
| Receipt signatures | Ed25519 compact JWS through `jose` and Web Crypto | The current process-local key verifies the returned allowed-purchase receipt; durable key custody is roadmap |
| Hashing | Web Crypto SHA-256 | Built in, portable, and dependency-light |
| Payment effect | Stripe server SDK in sandbox only | Active only for Buy an Item and never moves real money |
| Container deployment | Multi-stage Bun image plus Docker Compose | Implemented for local use and the Hostinger launchpad |
| UI styling | Modular React components and repository-owned CSS | The current interface does not depend on Tailwind or shadcn/ui |
| Tests | `bun test` | Built-in TypeScript test runner with watch, mocking, snapshots, and CI support |
| Verification workflow | Repository scripts for formatting, typecheck, tests, builds, and targeted provider evidence | GitHub Actions is not required by the current build |
| Observability | Safe structured broker logs, reduced evidence, persistent alert outbox, private n8n subscriber, and platform logs | Keeps application telemetry separate from authoritative enforcement evidence |

The original candidate stack included a Vercel Bun Function broker, Neon,
Drizzle, Tailwind, shadcn/ui, `mcp-handler`, and GitHub Actions. None is a
current runtime dependency. They remain optional roadmap choices only if a
future requirement justifies them.

### 7.1 Bun and Vercel decision

Bun is the workspace package manager, test runner, build runner, broker runtime,
and pinned Docker runtime. Vercel builds and serves the Next.js application.
The broker does not depend on Vercel's Bun Functions runtime. This separation
keeps the public interface replaceable without moving the authority ledger,
provider credentials, or deterministic enforcement boundary.

### 7.2 Database decision

The current public broker uses the same Bun SQLite adapter as local execution.
For the bounded purchase service its authority database defaults to process-local
`:memory:` storage. The persistent Docker volume currently protects the abuse
budget, milestone, circuit-breaker, and alert-outbox SQLite state, not a durable
cross-restart action ledger.

A durable action-ledger path, recovery test, retention policy, and migration
strategy are roadmap requirements before broader persistence claims. Neon or
another transactional database may become a future adapter, but no Neon or
Drizzle dependency is active today.

### 7.3 Policy engine decision

Use a small deterministic TypeScript evaluator for v1, behind a `PolicyEngine` interface.

Defer Cedar until after the end-to-end demo is proven. Cedar is a strong semantic match for principal, action, resource, and context authorization, and its default-deny model is attractive. However, cumulative money and action budgets still require transactional application state, and a Rust/Wasm integration adds sprint risk.

Do not use Open Policy Agent for v1. OPA is mature and capable, but Rego, a sidecar or Wasm build, and separate state accounting are unnecessary for the first Fence vocabulary.

Do not make NeMo Guardrails, Guardrails AI, LangChain, or LlamaFirewall core dependencies. They can later become optional content and prompt-injection scanners. They do not replace the authoritative broker.

## 8. Docker deployment, current

Docker is not merely proposed. The hardened broker image and Compose package
are implemented, and the same package runs on the private Hostinger launchpad.
It can also be run locally by users who want the broker beside their agents.

### 8.1 Windows and WSL arrangement

- Docker Desktop runs on Windows using its WSL 2 backend.
- The canonical source remains in native WSL.
- John can run `docker compose up` from the WSL repository while Docker Desktop supplies the engine.
- Built images and named volumes are managed by Docker Desktop.
- We do not maintain a second Windows-side Git checkout.

### 8.2 Implemented containers and Compose layers

The core application container is:

- `taskfence-broker`: Bun runtime, HTTP broker, policy engine, SQLite state, and provider adapters.

Optional Compose layers add the outbound-only `cloudflared` connector and the
private n8n alert subscriber. The public web interface remains on Vercel. A
separate database container is not needed because SQLite is embedded.

### 8.3 Container security defaults

- Run as the non-root `bun` user.
- Bind the HTTP endpoint to `127.0.0.1` by default.
- Use a named volume only for `/data`.
- Make the root filesystem read-only where practical.
- Mount only user-approved project directories, never an entire home directory or filesystem root.
- Never mount the Docker socket into the broker.
- Keep secrets in environment variables or Docker secrets, not in the image.
- Add a health check and graceful shutdown.
- Pin the Bun base image to the repository's tested Bun version.

### 8.4 Future distribution

Publishing versioned images to a registry remains roadmap work. The tracked
Compose package can currently build and run the image with:

```bash
docker compose up -d
```

or a documented `docker run` command with a named data volume and explicit configuration.

## 9. Lean repository layout

Keep the hackathon implementation compact:

```text
taskFence_Ai/
|-- apps/
|   |-- web/                         # Next.js, TaskFence.me, public demo
|   `-- broker/                      # Bun local service and MCP entrypoint
|-- packages/
|   `-- core/
|       |-- src/schema/              # Fence, action, decision, receipt schemas
|       |-- src/policy/              # deterministic evaluator
|       |-- src/ledger/              # reservation and settlement ports
|       |-- src/providers/           # simulated and Stripe sandbox interfaces
|       |-- src/crypto/              # signing, verification, receipt hashing
|       `-- src/grants/              # local provider, optional future adapters
|-- tests/
|   `-- enforcement/                 # proof of allow, deny, cap, expiry, revoke
|-- docker/
|   |-- Dockerfile
|   `-- compose.yaml
|-- docs/
|-- .codex-plugin/
|-- hooks/
|-- skills/
|-- package.json                     # Bun workspaces
|-- bun.lock
`-- vercel.json
```

This preserves the current recommendation to keep one core package during the sprint. We can split policy, ledger, providers, and crypto into separate packages after the product works end to end.

## 10. Minimum enforcement test suite

The core claim is not complete until automated tests prove all of these:

1. Exact allowed scope succeeds.
2. Unlisted scope is denied before provider execution.
3. Per-action amount cap is enforced.
4. Cumulative cap is atomic under concurrent calls.
5. Wrong counterparty is denied.
6. Expired Fence is denied.
7. Revoked Fence is denied immediately.
8. Maximum action count is enforced.
9. Duplicate idempotency key cannot double spend.
10. Provider failure releases or reconciles a reservation safely.
11. Receipt chain tampering is detectable.
12. Missing policy or ledger state fails closed.
13. Suspended, exhausted, or orphaned child Fences are denied.
14. A child Fence cannot broaden scope, cap, expiry, counterparty, resource, delegation, or disclosure.
15. Parent revocation invalidates child Fences, sessions, approvals, and unsettled work safely.
16. Unknown critical constraints fail closed.
17. A provider result containing a forbidden field is redacted or denied before the agent sees it.
18. Raw prompts, secrets, credentials, and unrestricted provider results do not enter receipts or normal logs.
19. Replay with a new idempotency key but a consumed context nonce is denied.
20. Derived dashboard state can be reconstructed from Fence transitions and signed receipts.

## 11. Comparison with the initial standalone assessment

| Initial recommendation | Current decision | Change |
|---|---|---|
| Standalone, chain-agnostic product | Keep | This is still the strongest product and sprint boundary |
| Broker as authoritative enforcement boundary | Keep and strengthen | All real provider implementations live behind it |
| Local grant provider | Keep | It becomes the default and makes TFA independently useful |
| SQLite | Keep in the Bun broker | The current public action ledger is process-local; durable action storage remains roadmap |
| Ed25519 signatures | Keep with a narrow current claim | `jose` signs the minimal allowed-purchase receipt with an ephemeral process-local key; durable keys remain roadmap |
| Hash-chained receipts | Keep as a production target | Idempotency, reservations, settlement, event reconstruction, and one signed receipt exist; a durable cross-run chain does not |
| Normal timestamps | Keep | Use database time for cloud decisions and explicit expiry semantics |
| Midnight, AgenticDID, and HelixCTW as optional adapters | Keep | Do not put them on the critical path for the public demo |
| Codex hooks as defense in depth | Keep | Current docs now confirm `permissionDecision`, but also confirm incomplete tool coverage |
| No heavy external policy engine for v1 | Keep | Preserve a `PolicyEngine` seam for Cedar later |

The initial assessment was directionally correct. Bun, Vercel, Hostinger,
Cloudflare, Docker, SQLite, OpenAI, and Stripe sandbox add deployment and
demonstration detail without changing the central broker architecture. Neon is
an optional future storage adapter, not part of the current public topology.

## 12. Documentation alignment

The active documentation set is now aligned around a standalone v1 with optional DIDzM adapters:

1. `README.md` and `docs/README.md` provide the public proof path and active documentation navigation.
2. The July 20 addendum in this document records the current technical topology.
3. `MASTER_PLAN.md` records build history, submission work, and roadmap sequencing.
4. `DIDZM_SAFEGUARDS_INTEGRATION.md` records the source analysis and adopted safeguards.
5. `PROJECT_DECISIONS.md` records stable product and protocol decisions.
6. Historical external-opinion packets are indexed under `docs/Archive/` and are not implementation instructions.

## 13. Historical build gate, satisfied

John opened the build gate on 2026-07-18. It is a completed historical
milestone, not a current blocker. The resulting decisions are:

- [x] Bun workspaces and `bun test`.
- [x] Next.js App Router on Vercel for the public interface.
- [x] Bun on Hostinger Docker for the authoritative broker, rather than a Vercel Bun Function broker.
- [x] OpenAI Agents SDK with one proposal-only shopping tool.
- [x] Deterministic TypeScript enforcement and Bun SQLite.
- [x] MCP TypeScript SDK v1 for the limited preview and decision surface.
- [x] Simulated shopping adapter as a deterministic fixture and fallback.
- [x] Stripe sandbox for Buy an Item only, with live keys rejected.
- [x] Hardened Docker and Compose deployment with canonical source in WSL.
- [x] Midnight, AgenticDID, HelixCTW, Cedar, OPA, Neon, Drizzle, and broader agent adapters deferred from the current runtime.

Future work follows John's current task-specific instruction and the release
checklist. This document no longer imposes a separate build-start approval
gate.

## 14. Official references

The repository README contains the maintained link catalog for the proposed stack. The most decision-critical references are:

- [OpenAI Agents SDK guardrails](https://openai.github.io/openai-agents-js/guides/guardrails/)
- [OpenAI Agents SDK human approvals](https://openai.github.io/openai-agents-js/guides/human-in-the-loop/)
- [Codex hooks](https://learn.chatgpt.com/docs/hooks)
- [MCP TypeScript SDK v1](https://ts.sdk.modelcontextprotocol.io/)
- [Bun workspaces](https://bun.sh/docs/pm/workspaces)
- [Bun SQLite](https://bun.sh/docs/runtime/sqlite)
- [Vercel Bun runtime](https://vercel.com/docs/functions/runtimes/bun)
- [Vercel Functions runtimes and filesystem](https://vercel.com/docs/functions/runtimes)
- [Stripe testing and sandboxes](https://docs.stripe.com/testing)
- [Docker Desktop WSL 2 backend](https://docs.docker.com/desktop/features/wsl/)
