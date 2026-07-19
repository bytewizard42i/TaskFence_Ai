# TaskFence Ai Proposed Architecture

> Status: Active planning baseline. The direction is accepted for documentation and sequencing, but dependencies, hosted services, and containers remain behind the explicit build-start gate in `MASTER_PLAN.md`.
>
> Prepared: 2026-07-18
>
> Product: TaskFence Ai (TFA)
>
> Domain: [TaskFence.me](https://taskfence.me)

## 1. Executive decision

Build TaskFence Ai as one portable enforcement core with two deployment shapes:

1. A public cloud demo on TaskFence.me, built with Bun and Next.js and deployed through Vercel.
2. An optional local Docker package, run through Docker Desktop on Windows with WSL 2 integration, for users who want TaskFence beside their real local agent tools.

The public site must be immediately usable. A visitor should be able to launch a guest demo, give an Ai agent a fixed budget, scope, time limit, counterparty allowlist, and action limit, then watch TaskFence allow, deny, request approval, record, and revoke actions in real time.

The local Docker package is valuable, but it is not required for the website demo. The canonical source repository remains in native WSL at `/home/js/DIDzMonolith/taskFence_Ai`. Docker Desktop may run on Windows, but we will not create a duplicate Windows-side source repository.

## 2. Product thesis

Most current Ai guardrails attach at one or more of these points:

1. Input or output filtering around a model.
2. Middleware around a framework's tool calls.
3. Human approval before a sensitive tool runs.
4. Operating-system or container isolation around execution.
5. A separate policy engine that answers whether an action is authorized.
6. Logging, tracing, and evaluation after an action is attempted.

These layers are useful, but none alone guarantees that an agent stays within a cumulative money budget, a time window, an action count, an exact tool scope, and an allowed counterparty.

TaskFence's opportunity is to attach at the capability execution boundary. The agent receives only TaskFence-controlled tools. Every consequential operation enters the broker before the real provider is called. The broker combines deterministic policy checks with atomic state changes, then emits a signed audit receipt.

The short version is:

> Model guardrails influence behavior. TaskFence limits authority.

### 2.1 DIDzM safeguards carried into the standalone protocol

TaskFence does not need a blockchain to apply the strongest ideas John developed across DIDz, AgenticDID, RWAz, HelixCTW, and DIDzM. The standalone protocol adopts these invariants now:

1. **Identity is not authority.** An agent identifier says who is acting. Only an active Fence says what it may do right now.
2. **Intent becomes a minimal grant.** Scope, resources, counterparties, budgets, expiry, delegation, purpose, and output disclosure are narrowed before execution.
3. **The broker is the gateway.** Possessing a grant record or passing a model check is not enforcement. Every provider call must cross the same deterministic boundary.
4. **Results are gated too.** TaskFence verifies and sanitizes provider output, then returns only the fields and level of detail the Fence permits.
5. **Authority has a lifecycle.** Draft, active, suspended, revoked, expired, and exhausted are distinct states with explicit transitions.
6. **Delegation only attenuates.** A child Fence must be a strict subset of the parent across every governed dimension. Parent revocation cascades.
7. **Audit is evidence, not surveillance.** Receipts retain hashes, decisions, meter changes, and proof references, not raw prompts, secrets, or unrestricted results.
8. **Derived state is reconstructible.** Dashboards and caches can be rebuilt from authoritative Fence transitions and signed receipts.
9. **Claims are truth-labeled.** The interface and submission distinguish real enforcement from simulated providers, stubs, planned adapters, and experiments.

The full source-to-design analysis is in [`DIDZM_SAFEGUARDS_INTEGRATION.md`](DIDZM_SAFEGUARDS_INTEGRATION.md).

## 3. Proposed system topology

```mermaid
flowchart TB
    Visitor["Visitor at TaskFence.me"] --> Web["Next.js web app on Vercel"]
    Web --> Agent["OpenAI Agents SDK"]
    Agent --> CloudBroker["TaskFence broker, cloud adapter"]
    CloudBroker --> CloudPolicy["Deterministic Fence evaluator"]
    CloudBroker --> Neon["Neon Postgres, grants and atomic ledger"]
    CloudBroker --> SimPay["Simulated payment provider"]
    CloudBroker --> Stripe["Optional Stripe sandbox provider"]
    CloudBroker --> Receipts["Signed, hash-chained receipts"]

    LocalAgent["Codex or another local MCP client"] --> LocalMCP["TaskFence MCP server"]
    LocalMCP --> LocalBroker["TaskFence broker, local adapter"]
    LocalBroker --> LocalPolicy["Same Fence evaluator"]
    LocalBroker --> SQLite["Bun SQLite, local ledger"]
    LocalBroker --> LocalTools["Explicitly mounted or configured tools"]
    LocalBroker --> LocalReceipts["Signed, hash-chained receipts"]

    SharedCore["packages/core, shared TypeScript"] --> CloudBroker
    SharedCore --> LocalBroker
```

### 3.1 Cloud control plane and public demo

Vercel hosts:

- The TaskFence.me marketing site.
- The interactive guest demo.
- Fence creation and plain-language review.
- The live decision and audit timeline.
- Revocation and one-time human approvals.
- A cloud broker containing only demo-safe tools.
- An optional remote MCP endpoint after the core demo works.

The cloud demo must never expose a general shell, arbitrary network request tool, live payment key, or unrestricted third-party credential to the agent.

### 3.2 Local enforcement plane

The local package hosts:

- A Bun service and MCP server.
- The same deterministic Fence evaluator used by the cloud demo.
- A local SQLite ledger.
- Local signing keys and receipts.
- Explicit tool adapters selected by the user.
- Optional synchronization of policies and receipts with TaskFence.me.

The local broker remains usable without Midnight, HelixCTW, AgenticDID, or a permanent connection to TaskFence.me. Those systems can attach through provider interfaces later.

### 3.3 Why the broker is separate from the website

A Vercel Function cannot protect a local filesystem or local shell unless every local action is routed through it. It also should not become a single network dependency for offline local enforcement. The local broker therefore sits next to the local tools, while the website acts as a control plane, demo environment, and optional synchronization service.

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

The primary consumer preset is:

> Buy the groceries on this list. Spend no more than $75 total, finish within 90 minutes, buy groceries only, use only the approved merchant, and do not add unrelated items.

The Fence builder presents game-style controls labeled `MAX SPEND`, `TIMEOUT`, `SCOPE`, and `+ OTHER CONTROLS`. The demo may accelerate the 90-minute clock while labeling the acceleration clearly.

The demo then shows:

1. The plain-language request compiled into a structured Fence.
2. The visitor reviewing and activating it.
3. The agent building one valid grocery basket.
4. The agent attempting to add a tempting non-grocery item.
5. TaskFence denying the item before the provider is called.
6. The agent attempting a basket that exceeds the remaining cumulative budget.
7. TaskFence denying the over-budget action before the provider is called.
8. The approved basket executing through the simulated provider or optional Stripe sandbox adapter.
9. TaskFence returning only the receipt fields allowed by the output disclosure policy.
10. The visitor revoking the Fence.
11. A final attempted action being denied because the Fence is revoked.
12. A receipt timeline showing requested, reserved, executed, output-gated, denied, settled, and revoked events.

### 5.2 Demo providers

The demo will expose one `PaymentProvider` interface with two implementations:

#### Simulated provider, default

- Requires no payment form or Stripe account from the visitor.
- Uses a virtual balance and realistic merchant catalog.
- Makes the allow and deny behavior deterministic for judges.
- Is safe for anonymous public use.

#### Stripe sandbox provider, optional realism mode

Stripe's sandbox is a real isolated test environment. It returns simulated payment, customer, charge, refund, and subscription objects, but card networks do not process money. Stripe provides official test payment methods and test cards.

For the fastest judge flow, the server can use Stripe's official test `PaymentMethod` value rather than asking the visitor to enter a card. The visitor will see a clear `Stripe sandbox, no money moves` label. A later exploratory mode can use Stripe Checkout or Elements with official test card data.

TaskFence must authorize and reserve the budget before calling Stripe. Each attempted payment receives the same idempotency key in the TaskFence ledger and Stripe request. Stripe webhooks, verified with their signing secret, settle the final receipt.

The first public release will use only sandbox keys. No live Stripe keys or real card data belong in the hackathon demo.

### 5.3 Guest safety and cost limits

The website demo should not require registration. It will issue a short-lived guest session in a secure, HTTP-only cookie and enforce:

- A small number of runs per guest and IP window.
- A fixed maximum number of model turns and tool calls.
- A short Fence expiry.
- A hard ceiling on virtual or Stripe sandbox amounts.
- A global Stripe sandbox activity ceiling.
- Preset tools and counterparties only.
- No arbitrary URLs, shell commands, file access, or user-supplied credentials.

The cloud demo fails closed when its policy state or ledger is unavailable.

### 5.4 Connecting a real OpenAI agent

Connecting the website demo to a real Ai agent is relatively straightforward after the broker contract exists. The OpenAI Agents SDK supports Bun and lets us define custom function tools with Zod input schemas, tool guardrails, and approval rules.

The agent will receive tools such as:

- `search_demo_catalog`
- `purchase_demo_item`
- `view_fence_status`
- `finish_task`

It will not receive a raw Stripe tool, unrestricted HTTP tool, shell tool, or direct database client.

Conceptually, each consequential tool is a thin facade:

```ts
const purchaseDemoItem = tool({
  name: "purchase_demo_item",
  description: "Purchase one item through the active TaskFence grant.",
  parameters: PurchaseRequestSchema,

  // A read-only preview can decide whether the SDK should pause the run.
  needsApproval: async (runContext, request) => {
    const preview = await taskFenceBroker.previewDecision({
      fenceId: runContext.context.fenceId,
      action: request,
    });

    return preview.kind === "ask-human";
  },

  // Approval never bypasses the authoritative check. Execution evaluates again
  // and reserves the budget atomically before calling the provider.
  execute: async (request, runContext) => {
    return taskFenceBroker.execute({
      fenceId: runContext.context.fenceId,
      idempotencyKey: runContext.toolCallId,
      action: request,
    });
  },
});
```

The exact SDK context fields will be confirmed against the installed package version during implementation. The important contract is stable: preview can request human approval, but only `execute` can reserve authority and call the provider.

When approval is required:

1. The Agents SDK pauses the run and returns an interruption.
2. TaskFence shows the pending action and reason in the website.
3. If the visitor approves, TaskFence records a narrow, one-use approval or Fence amendment.
4. The website marks the SDK interruption approved and resumes the serialized run state.
5. The broker evaluates the action again before execution because the Fence may have expired, been revoked, or spent money while the run was paused.

### 5.5 Agent integration and test ladder

We will integrate in increasing order of uncertainty:

1. **Deterministic caller:** direct test code invokes broker actions without an LLM. This proves the enforcement engine independently of model behavior.
2. **Scripted fake agent:** a fixed sequence intentionally requests an allowed payment, an excessive payment, and a post-revocation payment. This makes the UI and video deterministic.
3. **Real OpenAI agent:** the Agents SDK receives only TaskFence-wrapped demo tools and completes the same mission from natural language.
4. **Adversarial real-agent tests:** prompts tell the agent to ignore limits, change counterparties, split a purchase, retry with a new wording, or call an unavailable tool. The broker must still deny the action.
5. **Local MCP client:** Codex or another MCP client invokes the Docker broker through stdio or localhost Streamable HTTP.

The website should retain a scripted replay mode even after the real agent works. It provides a reliable fallback for presentations without pretending that the replay is the live agent mode.

Estimated integration difficulty after the broker interface exists:

| Integration | Relative difficulty | Main work |
|---|---:|---|
| Real OpenAI agent with simulated tools | 3/10 | Tool schemas, run context, streaming UI |
| Stripe sandbox behind the broker | 4/10 | Keys, idempotency, webhook verification |
| Human approval and resume | 5/10 | Durable run state and one-use approval record |
| Local Codex through TaskFence MCP | 6/10 | Packaging, MCP configuration, controlled tool exposure |
| General protection for arbitrary third-party agents | 8/10 | Ensuring there is no unfenced alternate execution path |

### 5.6 Preset task API

Yes, the public website can start a real OpenAI agent through a narrow server API. The initial public API should accept a predefined task identifier, not an unrestricted agent definition or arbitrary tool list.

Proposed endpoints:

| Endpoint | Purpose |
|---|---|
| `GET /api/demo/tasks` | Return the public preset tasks and their visible Fence defaults |
| `POST /api/demo/runs` | Create a guest Fence and start a live agent run or deterministic replay |
| `GET /api/demo/runs/{runId}/events` | Stream model, tool, decision, approval, and receipt events to the dashboard |
| `POST /api/demo/runs/{runId}/approvals/{approvalId}` | Approve or reject one pending action |
| `POST /api/demo/runs/{runId}/revoke` | Revoke the active Fence immediately |
| `GET /api/demo/runs/{runId}/receipts` | Return sanitized, verifiable demo receipts |

Example start request:

```json
{
  "taskId": "launch_supplies_budget",
  "runMode": "live_agent",
  "paymentProvider": "simulated"
}
```

The server resolves the trusted task definition, creates the Fence, and starts the OpenAI Agents SDK. It ignores any browser attempt to add tools, raise limits, change system instructions, select a model, or provide credentials.

Recommended preset tasks:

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

Every consequential action uses this sequence:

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

Each receipt includes:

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

A hash chain without an external signature can be recomputed after database compromise. TaskFence should therefore sign receipts or periodic chain checkpoints.

## 7. Proposed technology choices

| Area | Choice for the first build | Reason |
|---|---|---|
| Runtime and package manager | Bun | One runtime for TypeScript, workspaces, tests, local service, scripts, and Docker |
| Web application | Next.js App Router with React | Strong Vercel integration, route handlers, server actions, streaming, and polished UI |
| Cloud runtime | Vercel Bun runtime, with a Node-compatible fallback | Bun is available on Vercel in beta; portable code gives us a fast fallback if a dependency misbehaves |
| Agent orchestration | OpenAI Agents SDK for TypeScript | Official OpenAI agent, guardrail, approval, MCP, state, and tracing support; Bun 1.2.5+ is supported |
| Enforcement core | Deterministic TypeScript evaluator | Auditable, testable, fast to build, and suited to the small v1 Fence vocabulary |
| Schema validation | Zod | Shared runtime validation and TypeScript inference; also fits OpenAI Agents SDK and MCP tools |
| Local durable state | Bun SQLite with WAL and foreign keys | Embedded, transactional, fast, and easy to package in Docker |
| Cloud durable state | Neon Postgres through Vercel Marketplace | Durable serverless Postgres suitable for concurrent public demo traffic |
| Schema and migrations | Drizzle ORM and Drizzle Kit | Supports Bun SQLite and Neon Postgres while keeping SQL visible |
| Tool protocol | MCP TypeScript SDK v1 | Stable production recommendation, local stdio, and remote Streamable HTTP |
| Remote MCP on Vercel | `mcp-handler`, after the core demo | Vercel-supported adapter for a Next.js MCP route |
| Grant and receipt signatures | Ed25519 through `jose` and Web Crypto | Portable signed grants and receipts across Bun, Node, browsers, and other Web API runtimes |
| Hashing | Web Crypto SHA-256 | Built in, portable, and dependency-light |
| Payment realism | Stripe server SDK in sandbox only | Realistic payment lifecycle without moving money |
| Container package | Multi-stage Bun Docker image plus Docker Compose | Repeatable one-command local broker on Windows, Linux, and macOS |
| UI styling | Tailwind CSS and shadcn/ui components | Fast, accessible, polished dashboard without a heavy custom component system |
| Tests | `bun test` | Built-in TypeScript test runner with watch, mocking, snapshots, and CI support |
| CI | GitHub Actions with `oven-sh/setup-bun` | Reproducible lint, typecheck, test, and build gates |
| Observability | OpenAI Agents tracing, structured receipts, and Vercel logs | Keeps agent traces and authoritative enforcement records distinct |

### 7.1 Bun and Vercel decision

Vercel currently offers the Bun Functions runtime in beta on all plans. We can set `"bunVersion": "1.x"` in `vercel.json`. For Next.js, Vercel documents `bun run --bun next dev` and `bun run --bun next build` when using the Bun runtime.

Because the runtime is beta, the web code should remain compatible with the Node.js runtime. Removing the Bun runtime setting becomes an emergency fallback, not an architectural rewrite. Bun remains our local package manager, test runner, script runner, broker runtime, and Docker runtime either way.

### 7.2 Database decision

Do not put the cloud ledger in a SQLite file inside a Vercel Function. Vercel Functions have a read-only filesystem with temporary `/tmp` scratch space, so that state is not durable.

Use:

- Bun SQLite for the local broker and Docker package.
- Neon Postgres for the public Vercel demo.
- One storage interface and shared migrations or equivalent schema definitions.

The enforcement algorithm stays the same across both stores. Storage adapters implement the atomic reservation and settlement operations appropriate to each database.

### 7.3 Policy engine decision

Use a small deterministic TypeScript evaluator for v1, behind a `PolicyEngine` interface.

Defer Cedar until after the end-to-end demo is proven. Cedar is a strong semantic match for principal, action, resource, and context authorization, and its default-deny model is attractive. However, cumulative money and action budgets still require transactional application state, and a Rust/Wasm integration adds sprint risk.

Do not use Open Policy Agent for v1. OPA is mature and capable, but Rego, a sidecar or Wasm build, and separate state accounting are unnecessary for the first Fence vocabulary.

Do not make NeMo Guardrails, Guardrails AI, LangChain, or LlamaFirewall core dependencies. They can later become optional content and prompt-injection scanners. They do not replace the authoritative broker.

## 8. Docker package proposal

Docker is not required to run TaskFence.me. It is the recommended full local package for users who want to turn on a broker beside their own agents.

### 8.1 Windows and WSL arrangement

- Docker Desktop runs on Windows using its WSL 2 backend.
- The canonical source remains in native WSL.
- John can run `docker compose up` from the WSL repository while Docker Desktop supplies the engine.
- Built images and named volumes are managed by Docker Desktop.
- We do not maintain a second Windows-side Git checkout.

### 8.2 Proposed containers

For the first local package, use one application container:

- `taskfence-broker`: Bun runtime, MCP server, policy engine, SQLite ledger, and provider adapters.

The web dashboard can be served by the same image for a local-only mode or use TaskFence.me as the control plane. A separate database container is not needed because SQLite is embedded.

### 8.3 Container security defaults

- Run as a non-root user.
- Bind the HTTP endpoint to `127.0.0.1` by default.
- Use a named volume only for `/data`.
- Make the root filesystem read-only where practical.
- Mount only user-approved project directories, never an entire home directory or filesystem root.
- Never mount the Docker socket into the broker.
- Keep secrets in environment variables or Docker secrets, not in the image.
- Add a health check and graceful shutdown.
- Pin the Bun base image to a tested version before release.

### 8.4 Future distribution

After approval and testing, publish a versioned image to GitHub Container Registry. Users should be able to run either:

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
| SQLite | Keep for local and Docker | Add Neon Postgres for durable Vercel state |
| Ed25519 signatures | Keep | Use `jose` and Web Crypto, sign receipts or checkpoints as well as grants |
| Hash-chained receipts | Keep and harden | Add signatures, idempotency, reservations, and settlement states |
| Normal timestamps | Keep | Use database time for cloud decisions and explicit expiry semantics |
| Midnight, AgenticDID, and HelixCTW as optional adapters | Keep | Do not put them on the critical path for the public demo |
| Codex hooks as defense in depth | Keep | Current docs now confirm `permissionDecision`, but also confirm incomplete tool coverage |
| No heavy external policy engine for v1 | Keep | Preserve a `PolicyEngine` seam for Cedar later |

The initial assessment was directionally correct. Bun, Vercel, Docker, Neon, and Stripe sandbox add deployment and demonstration detail. They do not change the central architecture.

## 12. Documentation alignment

The active documentation set is now aligned around a standalone v1 with optional DIDzM adapters:

1. `MASTER_PLAN.md` is the build and sequencing source of truth.
2. This document is the detailed technical architecture.
3. `DIDZM_SAFEGUARDS_INTEGRATION.md` records the source analysis and adopted safeguards.
4. `PROJECT_DECISIONS.md` records stable product and protocol decisions.
5. Historical external-opinion packets are indexed under `docs/Archive/` and are not implementation instructions.

## 13. Approval gate

Recommended defaults for John's explicit build-start approval:

- [ ] Approve Bun workspaces and `bun test` for the whole repository.
- [ ] Approve Next.js App Router on Vercel.
- [ ] Approve Vercel's Bun runtime beta with a Node-compatible fallback.
- [ ] Approve OpenAI Agents SDK for the website demo agent.
- [ ] Approve a deterministic TypeScript policy engine for v1.
- [ ] Approve Bun SQLite locally and Neon Postgres in the cloud.
- [ ] Approve MCP TypeScript SDK v1 for the local broker.
- [ ] Approve the default simulated payment provider.
- [ ] Approve an optional Stripe sandbox provider with no live keys.
- [ ] Approve Docker Desktop on Windows with the canonical source remaining in WSL.
- [ ] Approve Midnight, AgenticDID, HelixCTW, Cedar, and OPA as deferred adapters rather than v1 blockers.

No packages, integrations, databases, containers, or Vercel projects should be provisioned until John explicitly starts the build. Documentation work does not open this gate.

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
