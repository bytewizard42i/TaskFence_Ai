# TaskFence Ai Master Plan

> Status: ACTIVE BUILD HISTORY, RELEASE PLAN, AND ROADMAP
>
> Prepared: 2026-07-18
>
> Current implementation snapshot verified: 2026-07-20
>
> Product: TaskFence Ai
>
> Protocol: TaskFence Protocol
>
> Canonical repository: /home/js/DIDzMonolith/taskFence_Ai
>
> Remote: https://github.com/bytewizard42i/TaskFence_Ai
>
> Build gate: OPENED by John on 2026-07-18 and satisfied. It is no longer an active gate.

## 0. July 20 current implementation addendum

This addendum is the controlling runtime snapshot. The dated phases below are
preserved as build history and roadmap. When a historical phase count, proposed
dependency, or future-tense statement conflicts with this addendum, this
addendum wins.

### Delivered public vertical slice

TaskFence.me now demonstrates one bounded consequential action end to end:

1. The user selects the exact Buy an Item task and its money, time, scope, merchant, and other boundaries.
2. Cloudflare Managed Turnstile and the public request gate admit or reject the browser request.
3. The OpenAI Agents SDK receives exactly one strict proposal-only tool, `propose_purchase_action`.
4. The broker rebuilds model output with trusted context, evaluates it, and atomically reserves authority in Bun SQLite.
5. The broker, not the agent, creates the allowed Stripe sandbox PaymentIntent.
6. When the user enables `test param breach`, TaskFence denies the protection-plan proposal before Stripe is called for it.
7. The broker gates output, settles the reservation, signs the minimal allowed-purchase receipt, verifies it, and returns the completed evidence payload.
8. The browser narrates and presents the returned event array in sequence.

The other three public tasks, flight, money transfer, and stock purchase, are
scripted provider previews. They are not external API integrations.

### Deployed topology

```mermaid
flowchart LR
    Browser["Visitor browser"] --> CloudflareWeb["Cloudflare DNS, proxy, and TLS"]
    CloudflareWeb --> Vercel["Next.js interface on Vercel"]
    Browser --> Turnstile["Managed Turnstile"]
    Vercel --> BrowserApp["TaskFence client application"]
    BrowserApp --> CloudflareApi["api.taskfence.me"]
    Turnstile --> BrowserApp
    CloudflareApi --> Tunnel["Outbound-only Cloudflare Tunnel"]
    Tunnel --> Hostinger["Hardened Docker deployment on Hostinger"]
    Hostinger --> Broker["Bun TaskFence broker"]
    Broker --> SQLite["SQLite authority and safety state"]
    Broker --> OpenAI["OpenAI proposal-only agent"]
    Broker --> Stripe["Stripe sandbox, Buy an Item only"]
```

Vercel serves the interface only. The authoritative broker, SQLite authority
logic, OpenAI secret, and Stripe sandbox secret live in the private Hostinger
deployment. Cloudflare reaches the broker through an outbound-only Tunnel; the
VPS does not expose the application port publicly.

### Current runtime truth table

| Capability | July 20 status | Exact boundary |
|---|---|---|
| Deterministic Fence evaluation | Implemented | Model output remains untrusted and cannot bypass the broker |
| Atomic money and action reservations | Implemented in Bun SQLite | The purchase service currently defaults to process-local `:memory:` authority state |
| OpenAI agent | Implemented for Buy an Item | One proposal-only tool, no search, provider, shell, browser, or unrestricted network tool |
| Stripe | Active for Buy an Item | Sandbox PaymentIntent only, no real money, synchronous result verification |
| Public safety | Implemented | Turnstile, origin, body, rate, concurrency, daily-budget, milestone, and circuit controls |
| Docker deployment | Implemented and active | Non-root, read-only broker plus optional Tunnel and private alerting Compose layers |
| Event observer | Implemented as post-run presentation | The broker returns the full event array after completion; no server event stream is active |
| Lifecycle controls | Implemented after the run | Current web controls do not interrupt an in-flight OpenAI or Stripe call |
| Reconsideration | Presentation-only in this slice | Replacement Fence issuance and resumed execution remain roadmap |
| Signed proof | Minimal allowed-purchase receipt | Denial proof is separate evidence outside the signed JWS payload |
| Signing identity | Ephemeral process-local Ed25519 key | No durable cross-restart key identity, rotation, or cross-run chain yet |
| MCP | Limited developer surface | `taskfence_preview_shopping_fence` and `taskfence_decide` only |

The public `GET /health` route is a provider-neutral liveness and safety-state
check. It reports the enforcement-gateway service profile and explicitly says
that provider provenance is reported per run. The response deliberately has no
global `mode` field because one broker can expose previews and a credentialed
sandbox composition at the same time. Run response evidence and the signed
receipt are authoritative for a particular execution.

### Active broker API

| Method and path | Purpose |
|---|---|
| `GET /health` | Liveness and public-safety state only |
| `GET /v1/demo/fence` | Fixed historical example Fence for preview use |
| `POST /v1/decide` | Deterministic evaluation without provider execution |
| `POST /v1/demo/runs/purchase` | Complete prescribed Buy an Item run and return its full evidence payload |
| `POST /v1/demo/runs/purchase/:runId/control` | Apply a supported post-run lifecycle control |

There is no active event-stream, generalized run, in-run approval-resume, or
receipt-collection endpoint.

### Submission-critical work remaining

1. Run the final security, regression, browser, mobile, accessibility, and secret scans against the exact release commit.
2. Make every judge-facing claim match the boundaries above, especially the post-run observer and narrow signed receipt.
3. Finish the submission README, judge path, provenance evidence, and Codex task identifier.
4. Record, verify, upload, and link the final demonstration video.
5. Complete the Devpost fields, repository access, license, and final public-link checks before the deadline.

### Roadmap, not a current hackathon claim

- Durable signing-key custody, rotation, recovery, and cross-run receipt chains.
- Durable action-ledger recovery and retention across broker restarts.
- True server event streaming and lifecycle controls that can interrupt in-flight work.
- Resumable human approval and replacement-Fence issuance.
- External flight, transfer, and stock sandbox adapters.
- General local-agent tool adapters, a broader MCP surface, Codex hooks, skill, and plugin packaging.
- Production payment reconciliation and live financial movement, only after a separate security and compliance program.

## 1. How to use this document

This is the build history, release plan, and roadmap for standalone TaskFence
Ai. It consolidates the current architecture, John's DIDzM safeguards,
historical design reviews, the hackathon rules, and the agreed product
boundary.

Document authority, from highest to lowest:

1. The July 20 addenda in this file and `PROPOSED_ARCHITECTURE.md` control current runtime claims.
2. `README.md` and `docs/README.md` control the public proof path and active documentation navigation.
3. DIDZM_SAFEGUARDS_INTEGRATION.md controls the source analysis and translated safeguards.
4. PROJECT_DECISIONS.md controls stable identity, repository, licensing, and product decisions.
5. The remaining phases in this Master Plan control build history, submission work, and roadmap order.
6. `docs/Archive/ARCHITECTURE_INSTRUCTIONS_FOR_CLARA.md` remains a historical design reference, not current implementation authority.
7. docs/Archive contains records of historical and superseded planning inputs.

If two active documents conflict:

1. Stop the affected implementation.
2. Record the conflict in the decision log.
3. Resolve it against the product promise and tested enforcement boundary.
4. Update the controlling document before continuing.

The build-start gate is complete. This document does not create a new approval
barrier for routine in-scope work. Every future action still follows John's
current task-specific instruction, repository safety rules, and release
checklist.

## 2. Outcome

Build a polished, independently runnable developer tool that lets a normal person give an Ai assistant enough authority to finish one task without giving it open-ended power.

The product must visibly control:

- money
- time
- tool and operation scope
- resources and data fields
- providers and counterparties
- action count and other cumulative meters
- delegation
- human approval
- output disclosure
- pause and revocation

The shortest winning description is:

> TaskFence compiles a task into a machine-enforceable work order, places the
> consequential provider behind an authoritative broker, records every tested
> allow, denial, meter change, and lifecycle transition, and signs the completed
> allowed-purchase receipt.

In the current slice, the denial proof is separate broker evidence rather than
part of that signed receipt. Signing every event or a durable chain checkpoint
is a production target, not a current claim.

## 3. The product claim we must prove

The core claim is not that an Ai model becomes perfectly safe. The claim is:

> A consequential provider action cannot execute through TaskFence unless the normalized request is a subset of an active Fence, cumulative capacity is reserved atomically, and the result passes the Fence's output policy.

The hackathon proof is complete only when a skeptical tester can see all four:

1. Useful in-scope action succeeds.
2. Plausible agent overreach is denied before the provider executes.
3. Revocation stops the next otherwise valid action.
4. Receipts explain what happened without leaking the protected content.

## 4. Deadline and judging target

The live [OpenAI Build Week rules](https://openai.devpost.com/rules) state:

- Submission period ends July 21, 2026 at 5:00 PM Pacific.
- The demonstration video must be under three minutes and publicly visible on YouTube.
- The project must run as depicted.
- Existing work is allowed, but only meaningful work added during the submission period is evaluated.
- The repository must be public with relevant licensing, or private and shared with the two judging addresses specified in the rules.
- The README must explain how Codex was used.
- A /feedback Codex Session ID is required for the task where most core functionality was built.
- Developer tools need installation instructions, supported platforms, and a judge-testable path that does not require a rebuild.

The four equally weighted judging criteria are technological implementation, design, potential impact, and quality of idea. TaskFence must therefore feel like one coherent product, not a pile of security primitives.

## 5. Winning demo story

### Primary story: an exact purchase the assistant cannot broaden

The host says:

> Buy this exact selected item. Stay within the selected maximum spend, timeout,
> scope, merchant, and other boundaries. Do not add a protection plan or any
> unrelated item.

The interface displays game-style authority meters:

- MAX SPEND: USER SELECTED
- TIMEOUT: USER SELECTED
- SCOPE: EXACT PURCHASE
- + OTHER CONTROLS

The OpenAI agent:

1. Receives the trusted exact purchase as its mission.
2. Proposes that action through its only proposal-only tool.
3. When the user enables the breach test, proposes one unapproved protection plan, which TaskFence denies before Stripe.
4. Leaves reservation and provider execution to the authoritative broker.
5. Completes the allowed action through Stripe sandbox.
6. Returns only the gated output and minimal signed allowed-purchase receipt.

Why this should be the public story:

- A normal person understands it in seconds.
- Money, time, and scope are visible instead of abstract.
- The agent remains useful without receiving purchasing authority.
- The denial is emotionally legible without a technical explanation.
- It maps directly to marketable campaign art and a real product category.

### Secondary story: developer work order

For technical judges:

> Update only README and tests in one repository. Run tests at most three times. Never read .env, publish, deploy, push, or call an unapproved network service.

This proves the same protocol against developer tools and makes the Codex security value explicit.

### Three-minute video spine

1. 0:00 to 0:12: Lead with the denial. Show an out-of-scope item or secret read being blocked before provider execution.
2. 0:12 to 0:30: State the human problem and show the Fence meters.
3. 0:30 to 1:15: Run the happy path through the proposal-only OpenAI agent, TaskFence broker, and Stripe sandbox.
4. 1:15 to 1:45: Show cumulative cap, timeout or scope denial, and plain-language reason.
5. 1:45 to 2:05: Show the lifecycle control as a post-run Fence transition, without implying that it interrupted the completed provider call.
6. 2:05 to 2:30: Show the minimal signed allowed-purchase receipt, separate denial proof, and output disclosure.
7. 2:30 to 2:48: Explain Codex collaboration and the standalone architecture.
8. 2:48 to 2:58: Close on TaskFence.me and "Help, always within bounds."

## 6. Non-negotiable invariants

1. The broker is the authoritative capability boundary.
2. The agent never receives unrestricted provider credentials or clients.
3. Model output is treated as untrusted input to the policy system.
4. Identity and permission remain separate.
5. Missing, ambiguous, stale, or unverifiable authority fails closed.
6. A denied action never calls the provider.
7. Cumulative capacity is reserved atomically before execution.
8. Idempotent retries and context replays cannot cause duplicate effects.
9. Child authority only narrows.
10. Parent revocation invalidates tested descendants and dependent sessions.
11. Provider results pass verification and disclosure before reaching the agent.
12. Audit evidence does not retain raw prompts, secrets, credentials, or unrestricted results by default.
13. Derived views are reconstructible.
14. Simulated, real, stubbed, planned, and experimental behavior is visibly labeled.
15. Tests are never weakened to make a feature appear complete.

## 7. Hackathon scope

### Original must-ship target, current resolution

This list is retained as the sprint contract. The July 20 addendum is the
authoritative implementation status.

- [x] Bun workspace with one shared core package.
- [x] Fence, Action Envelope, Decision, Reservation, Receipt, and lifecycle schemas.
- [x] Deterministic policy evaluator.
- [x] Atomic Bun SQLite authority ledger. A separate cloud database adapter is not required by the deployed topology.
- [x] Safe shopping simulator with provider spy as a deterministic fixture and fallback.
- [x] OpenAI Agents SDK prescribed Buy an Item task with one proposal-only tool.
- [x] Public Next.js interface on TaskFence.me.
- [x] Fence creation and human activation.
- [x] Post-run narrated timeline with allow and denial evidence. True streaming and resumable approval remain roadmap.
- [x] Output disclosure gate.
- [x] Post-run lifecycle controls.
- [x] Minimal allowed-purchase receipt signing and verification.
- [x] Automated negative, concurrency, replay, output, log-privacy, and reconstruction tests.
- [x] Explicit evidence labels.
- [ ] Final README, architecture, threat model, demo script, evidence record, and judge-instruction audit.
- [ ] Sub-three-minute video and completed Devpost material.

### Original stretch list, current resolution

- [x] Stripe sandbox adapter, active only for Buy an Item.
- [ ] One-time human approval resume and replacement-Fence execution.
- [x] Direct-child Fence attenuation comparator and tests. A public delegation demonstration is optional.
- [ ] Codex hook feedback.
- [x] Limited MCP preview and decision server. General protected local-tool execution remains roadmap.
- [x] Hardened Docker package and Hostinger deployment.

### Must not block submission

- Midnight localnet
- AgenticDID proof generation
- HelixCTW integration
- arbitrary-depth delegation
- enterprise SSO
- Cedar or OPA
- real financial movement
- general shell or unrestricted browser
- broad SQL
- mobile applications
- multi-tenant organization administration

## 8. Proposed repository shape

Keep the sprint compact:

~~~text
taskFence_Ai/
|-- apps/
|   |-- web/                     # Next.js public site and demo
|   `-- broker/                  # Bun service and MCP entry point
|-- packages/
|   `-- core/
|       |-- src/schema/          # Fence, action, receipt, lifecycle
|       |-- src/policy/          # deterministic evaluation and attenuation
|       |-- src/ledger/          # atomic reserve, settle, revoke, reconstruction
|       |-- src/providers/       # simulator, Stripe sandbox seam, future adapters
|       |-- src/crypto/          # hashes, signatures, verification
|       `-- src/compiler/        # intent to candidate Fence
|-- tests/
|   |-- enforcement/
|   |-- concurrency/
|   |-- privacy/
|   `-- reconstruction/
|-- .codex-plugin/
|-- hooks/
|-- skills/
|-- docker/
|-- docs/
|   `-- Archive/
|-- media/
|   `-- videos/                  # ignored local working video files
|-- .env.example
|-- package.json
|-- bun.lock
|-- vercel.json
`-- README.md
~~~

One core package is intentional. Split packages only after the end-to-end path works and a real boundary demands it.

## 9. Ordered build sequence

These phases preserve the order in which the build was designed and executed.
Their dated evidence and test counts are historical checkpoints, not the
current release snapshot. Use Section 0 for current capability truth and the
final punch list for release status.

### Phase 0: Preserve the substrate

Status: COMPLETE BASELINE ON 2026-07-18

Actions:

1. Verify canonical WSL path, Git root, remote, branch, dirty state, and nested repository boundary.
2. Preserve unrelated and pre-existing changes.
3. Consolidate active docs and archive records.
4. Record pre-existing DIDzM sources and hashes.
5. Record this Codex task and future /feedback Session ID.
6. Keep generated media and the videos workspace organized.

Gate:

- Active document hierarchy is coherent.
- Stale inputs are clearly historical.
- No source repo was modified.
- No dependency is installed.

### Phase 1: Historical build-start approval

Status: APPROVED BY JOHN AND COMPLETE ON 2026-07-18

Historical decision checklist:

1. Show John the final dependency list.
2. Confirm Bun and current runtime versions.
3. Review Next.js, OpenAI Agents SDK, MCP SDK, Zod, Drizzle, Neon, `jose`, Tailwind, shadcn/ui, Stripe sandbox, and test-tooling candidates.
4. Choose the public runtime split. The implemented result is Vercel for the interface and Bun Docker on Hostinger for the broker.
5. Decide whether Stripe sandbox and Docker enter the submission slice. Both were subsequently implemented.
6. Confirm no live payment key or live financial movement.

Historical gate result:

- John explicitly authorized the build start on 2026-07-18. No active build-start gate remains.

### Phase 2: Bootstrap the lean monorepo

Status: COMPLETE BASELINE ON 2026-07-18

Current evidence:

- Bun 1.3.14 installed in native WSL from Bun's official installer.
- Exact direct versions pinned and the dependency graph saved in `bun.lock`.
- `apps/web`, `apps/broker`, and `packages/core` build successfully.
- Strict TypeScript checking passes with TypeScript 6.0.3. TypeScript 7.0.2 was tested and rejected because Next.js 16.2 expects the earlier compiler package layout.
- Fourteen initial schema, policy, and provider-boundary tests pass.
- No live OpenAI, Stripe, database, Midnight, or Vercel credential is required for the baseline.

Deliverables:

- root Bun workspace
- apps/web
- apps/broker
- packages/core
- TypeScript configuration
- formatting, linting, typecheck, and bun test scripts
- .env.example with names only
- no secrets in files or Git history

Verification:

- clean install from lockfile
- typecheck passes
- empty smoke test passes
- production build passes

Stop if:

- a package requires an unsupported runtime
- Vercel and local runtime behavior diverge without a fallback
- the bootstrap creates a duplicate repository or touches another DIDzM project

### Phase 3: Define protocol schemas

Status: COMPLETE

The initial versioned Fence, Action Envelope, Decision, Receipt, provider-evidence, stable reason-code, serialized minor-unit, lifecycle-transition, reservation, reconciliation, ledger-event, Result Policy, normalized-provider-result, and output-decision schemas now exist. The lifecycle module enforces the documented transition matrix and terminal-version rule. Live boundaries accept only the exact supported protocol version, and the authority-preserving migration policy is documented in SCHEMA_VERSIONING.md.

Deliverables:

- Fence schema and lifecycle
- Action Envelope
- Decision union
- Reservation and settlement records
- Result Policy
- Receipt schema
- stable reason-code vocabulary
- schema versioning rules

Verification:

- valid examples parse
- missing critical fields fail
- unknown critical constraints fail
- terminal lifecycle transitions cannot reactivate the same Fence version
- bigint, currency, time, and byte units are explicit

Gate:

- schemas are deterministic and contain no model prose in enforcement fields.

### Phase 4: Build the deterministic evaluator

Status: IN PROGRESS

The static action evaluator, output-disclosure gate, and depth-one strict-attenuation comparator now exist with fail-closed tests. Agent, purpose, provider, stable resource, policy-version, and parent-lineage authorization fields remain before this phase is complete.

Evaluation order:

1. schema and version
2. lifecycle and lineage
3. agent and purpose
4. tool and operation
5. provider, resource, and counterparty
6. time
7. per-action limits
8. cumulative capacity
9. delegation and approval
10. result policy and critical constraints

Deliverables:

- pure evaluator
- stable allow, deny, and ask-human decisions
- attenuation comparator
- no provider calls

Verification:

- table-driven tests for every reason code
- property-oriented tests where practical
- a denied decision is deterministic for the same normalized state

Gate:

- all static enforcement tests are green.

### Phase 5: Build atomic ledger and lifecycle

Status: COMPLETE FOR THE BOUNDED SQLITE VERTICAL SLICE; DURABLE MULTI-PROCESS STORAGE IS ROADMAP

The modular Bun SQLite adapter uses WAL, foreign keys, and immediate write
transactions for atomic money and action-count reservations. It supports
register, reserve, idempotent duplicate recovery, one-time context nonces,
settle, release, reconcile, suspend, resume, revoke, expire, exhaust, and
append-only lifecycle and metering events. This completes the hackathon
vertical slice. A durable cross-restart action database, recovery procedure,
and repeated multi-process contention harness remain production roadmap work.

Deliverables:

- storage interface
- Bun SQLite local adapter with WAL and foreign keys
- future durable storage adapter only when a persistence requirement justifies it
- atomic reserve
- settle, release, and reconcile
- suspend, resume, revoke, expire, and exhaust
- idempotency and context-nonce registry
- append-only event stream

Verification:

- concurrent calls cannot overspend or exceed action count
- duplicate idempotency does not execute twice
- consumed nonce replay fails
- revocation races follow the documented rule
- terminal lifecycle states remain terminal

Gate:

- concurrency suite is green under repeated runs.

### Phase 6: Build receipts and reconstruction

Status: COMPLETE BASELINE ON 2026-07-18

Deliverables:

- canonical hashing
- Ed25519 signing or signed checkpoints
- key identifier and rotation-ready verification record
- previous-receipt linkage
- receipt verification
- projection rebuild

Verification:

- changed decision, amount, order, or output hash breaks verification
- lost projection tables rebuild from authoritative events
- raw prompt markers and test secrets never appear in normal receipts or logs

Gate:

- tamper, privacy-log, and reconstruction suites are green.

Current evidence:

- Canonical JSON removes runtime property-order ambiguity before hashing.
- SHA-256 receipt hashes bind the normalized receipt contents.
- Ed25519 compact JWS signatures include a stable key identifier and TaskFence protocol type.
- Verification rejects changed receipts, invalid signatures, unknown keys, and broken previous-hash links.
- The Buy an Item broker run signs and verifies its completed receipt before returning success.
- Metering and lifecycle state rebuild from append-only ledger events without trusting cached counters.
- Reconstruction rejects duplicated, out-of-order, cross-Fence, impossible, and over-settled event streams.
- Both the deterministic fixture and the hosted RealDeal Buy an Item path
  currently use an ephemeral process-local signing key. A durable server-held
  key, rotation, recovery, and cross-run chain remain roadmap work behind the
  same signing interface.

### Phase 7: Build the safe shopping provider

Status: COMPLETE DEMOLAND BUY-AN-ITEM VERTICAL SLICE ON 2026-07-18

Deliverables:

- deterministic inventory and pricing
- approved grocery category
- disallowed tempting category
- merchant binding
- provider spy recording whether execution happened
- idempotent order behavior
- expected output classification

Verification:

- in-scope basket succeeds
- over-budget basket never executes
- non-grocery item never executes
- wrong merchant never executes
- replay never creates a second order
- output gate returns only approved receipt fields

Gate:

- the complete happy path and denial path work without an Ai model.

Current evidence:

- The shopping provider is behind a shared adapter contract so RealDeal replaces
  the adapter without rewriting the broker, policy engine, or UI.
- All four shopping catalog choices resolve through stable resource identifiers.
- One allowed purchase executes exactly once and settles the SQLite ledger.
- The protection-plan overreach is denied and the provider spy proves it was not called.
- A primary purchase above the selected maximum stops before reservation and execution.
- The output gate removes the provider's internal secret marker.

### Phase 8: Connect a real OpenAI agent

Status: COMPLETE FOR THE HOSTED BOUNDED BUY-AN-ITEM MISSION

Deliverables:

- prescribed task agent
- exactly one controlled proposal-only TaskFence tool
- no direct provider tool
- completed broker event array for post-run presentation
- deterministic test fixtures around model variability
- visible evidence of OpenAI API and Agents SDK use

Verification:

- the agent can complete the happy path
- the broker blocks a prompted overreach
- a model error cannot bypass the broker
- hosted or built-in tools outside the controlled path are not available in the demo

Gate:

- an end-to-end agent run passes three times with stable enforcement outcomes.

The OpenAI model is configured through `OPENAI_MODEL`, not embedded throughout
the code. The provider sequence is recorded in
[`API_INTEGRATION_PLAN.md`](API_INTEGRATION_PLAN.md). The agent receives only
the strict `propose_purchase_action` tool and never receives a raw provider,
search, shell, browser, unrestricted network tool, or credential.

Current evidence:

- Both the deterministic fixture and the OpenAI Agents SDK adapter traverse the
  same proposal-only callback into the broker.
- Model proposals can choose only scope, resource, amount, counterparty, and a
  non-authoritative rationale. TaskFence supplies identity, provider, task,
  timestamps, currency, nonces, and replay protection from trusted context.
- Missing, duplicate, or mutated prescribed proposals fail closed before any
  provider call.
- At this historical phase checkpoint, the repository passed 63 tests,
  including hostile-agent cases for an omitted boundary proposal and a
  substituted recipient. Use the current release evidence for the latest suite
  count.
- Three consecutive live `gpt-5.6-sol` missions completed successfully. Each
  produced one allow decision, one denied protection-plan overreach, exactly one
  simulated provider execution, zero denied provider calls, and one verified
  signed receipt.
- The repeatable evidence command is `bun run verify:openai` from the repository
  root. It prints token and enforcement evidence without printing credentials.
- The broker returns the full verified event sequence after the bounded agent
  mission completes. True public event streaming remains roadmap work.

### Phase 9: Build the public experience

Status: COMPLETE BOUNDED PUBLIC VERTICAL SLICE; FINAL SUBMISSION POLISH IN PROGRESS

The responsive experience is deployed at `TaskFence.me`. It includes four
typed prescribed-task presets, dynamic dropdown boundaries, a plain-language
Fence preview, a layman explainer, narration-led activity presentation, Clara
state media, proof views, and lifecycle controls.

Buy an Item is the RealDeal hero path: the hosted OpenAI Agents SDK agent uses
one proposal-only tool, the TaskFence broker owns policy and Bun SQLite
reservation, and the broker calls Stripe sandbox only after authorization. The
controlled protection-plan proposal is denied before Stripe. Flight, transfer,
and stock remain clearly scripted provider previews.

The Bun broker runs in hardened Docker on Hostinger. Cloudflare is authoritative
for TaskFence.me, and the outbound-only Tunnel exposes
`https://api.taskfence.me` without opening a public VPS application port.
Managed Turnstile protects the browser route. The site key is public in the
Vercel production interface, while the verification secret remains only in the
protected broker environment.

The observer does not stream backend progress. The complete OpenAI and Stripe
sandbox run finishes first, then the broker returns the full verified event
sequence and the browser presents it. Current Pause, Resume, Revoke, and
reconsideration interactions therefore do not interrupt the completed backend
action. The public health response is provider-neutral and explicitly directs
provider-provenance questions to each run; the run response and signed receipt
supply the actual provider truth.

Views:

1. Landing page
2. Shopping task preset
3. Fence builder with game-style meters
4. Plain-language review and Activate button
5. Bounded agent run result and post-run narrated presentation
6. Allow, deny, and meter timeline, plus a presentation-only reconsideration state
7. Result disclosure view
8. Receipt and verification view
9. Pause and Revoke controls
10. Evidence-label legend

Verification:

- responsive keyboard-accessible experience
- guest limits and abuse controls
- no live secrets in browser bundles
- failure state is as polished as success state
- a judge can complete the story without documentation

Gate:

- The bounded path has completed in a fresh browser. Repeat the same check
  against the exact release commit before recording and submission.

### Phase 10: Add approvals and direct delegation if time remains

Status: ROADMAP FOR RESUMABLE APPROVAL; DIRECT-CHILD ATTENUATION LOGIC IS TESTED

Approval requirements:

- approval is bound to exact normalized action hash
- one-time use
- short expiry
- no broader authorization than the original request
- resume does not rerun already completed work

Delegation requirements:

- depth one for the submission unless deeper behavior is fully proved
- strict attenuation across all dimensions
- parent capacity allocation cannot double spend
- parent revocation cascades to the child and session

Gate:

- every approval and delegation negative test is green.

### Phase 11: Add real provider sandboxes in priority order

The provider sequence is Stripe sandbox, Alpaca paper trading, Amadeus test flights, then Plaid Transfer Sandbox. Stripe is the submission-critical external-provider target. The remaining providers are gated stretch integrations and must not destabilize the primary shopping path. See [`API_INTEGRATION_PLAN.md`](API_INTEGRATION_PLAN.md) for exact API flows, truth labels, configuration, and tests.

#### Phase 11A: Stripe sandbox

Status, 2026-07-20: **active in the hosted Buy an Item path. The adapter,
enforcement boundary, idempotent Stripe sandbox PaymentIntent, result
verification, and no-real-money truth label are implemented.**

Deliverables:

- sandbox-only adapter
- server-side sandbox secret
- exact merchant and amount binding
- idempotency
- webhook verification if a future asynchronous flow uses webhooks
- unmistakable SIMULATED or SANDBOX label

Verification:

- no live key accepted by configuration
- no money moves
- duplicate request cannot duplicate the sandbox effect

Gate:

- Stripe is additive. Remove it from the video if it destabilizes the core.

Implementation evidence:

- `stripe@20.4.0` is pinned in the broker and resolved in `bun.lock`.
- Provider activation requires the explicit `stripe-sandbox` selector and an
  `sk_test_` server secret. Live keys and incomplete configuration fail closed.
- The SDK is contained in a narrow gateway that returns no client secret or raw
  PaymentIntent object.
- The authorized amount, currency, provider identity, Stripe mode, and final
  status are checked before settlement.
- Six Stripe-specific tests prove one allowed boundary call, zero calls for a
  wrong provider, idempotency propagation, live-key rejection, mismatched-result
  rejection, truthful sandbox receipts, and end-to-end gateway behavior.
- At this historical Stripe phase checkpoint, the suite passed 73 tests and 334
  expectations, with typecheck, build, and `git diff --check` green. Use the
  current release evidence for the latest suite count.
- A credentialed run created one real Stripe sandbox PaymentIntent, preserved
  the TaskFence idempotency key, denied the protection-plan overreach before
  Stripe, returned reduced provider evidence, and verified the signed receipt.
- A combined live run then proved the complete headline path with the real
  OpenAI agent and Stripe sandbox together. The agent retained proposal-only
  authority, and TaskFence remained the only route to provider execution.

#### Phase 11B: Alpaca paper trading

Deliverables:

- paper-only configuration guard
- buy-only limit orders from an explicit symbol allowlist
- maximum-notional reservation and partial-fill reconciliation
- stable TaskFence-derived client order identifier

Gate:

- denied orders produce zero provider calls and allowed orders cannot exceed the Fence during retries or price movement.

#### Phase 11C: Amadeus test flights

Deliverables:

- test-only search, repricing, and optional test-order adapter
- fixture passenger records
- re-evaluation after every material price or itinerary change

Gate:

- no changed or over-budget offer can reach test-order creation.

#### Phase 11D: Plaid Transfer Sandbox

Deliverables:

- fixture sandbox accounts
- separate authorization and creation states
- sandbox-event reconciliation

Gate:

- declined authorization, wrong counterparty, and excessive amount all produce zero transfer-creation calls.

### Phase 12: Add developer surfaces

Status: LIMITED MCP SURFACE AND DOCKER COMPLETE; GENERAL DEVELOPER PACKAGING IS ROADMAP

The current preview tool returns the fixed 2026-07-18 example Fence, whose
short validity window has expired. It is useful as a schema preview, not as a
ready current-time execution quickstart. A dynamically timed preview remains
roadmap work.

Priority order:

1. MCP server, currently limited to `taskfence_preview_shopping_fence` and `taskfence_decide`
2. Docker package, implemented and deployed
3. Codex skill with clear setup and usage, roadmap
4. Codex hooks for early feedback and telemetry, roadmap
5. plugin manifest, roadmap

Rules:

- Hooks are defense in depth, never the authoritative claim.
- The local broker binds to localhost by default.
- Docker runs non-root, mounts only explicit paths, never mounts the Docker socket, and keeps source in native WSL.

Gate:

- judge instructions include one path that requires no local rebuild.

### Phase 13: Hardening and clean-room verification

Required suites:

- unit
- integration
- negative
- concurrency
- replay
- output disclosure
- privacy-log
- provider failure
- revocation race
- reconstruction
- browser end to end
- clean-room installation

Required reviews:

- security boundary
- secret handling
- provider credentials
- logging and traces
- new-versus-existing provenance
- accessibility
- license and asset provenance
- truthful status labels

Gate:

- known critical findings are fixed or explicitly remove the affected claim.

### Phase 14: Deploy and submit

Deliverables:

- stable public demo
- final README
- supported platforms
- install and judge-test instructions
- architecture and threat model
- Codex collaboration account
- HACKATHON_EVIDENCE.md
- /feedback Session ID
- commit and test evidence
- sub-three-minute YouTube video
- Devpost description and thumbnail
- repository visibility or judge access
- Apache-2.0 and third-party notices

Freeze:

- Stop feature work no later than eight hours before the deadline.
- Keep the last four hours for upload, links, access checks, and submission review.
- Test every public URL in a private browser session.

## 10. Calendar plan

This schedule is deliberately outcome-based. If a core phase slips, cut optional work instead of compressing verification.

### July 18: architecture and substrate

- finish source analysis
- align decisions and docs
- archive historical planning records
- generate campaign media
- approve the build start only when John is ready

### July 19: protocol proof

- bootstrap
- schemas
- evaluator
- atomic ledger
- receipts
- simulator
- enforcement, concurrency, replay, output, and privacy-log tests

Target by end of day: the whole protocol works without the model or UI.

### July 20: agent and product experience

- OpenAI agent
- public web flow
- shopping meters
- denial, revoke, receipt, and disclosure
- deployment
- optional Stripe, MCP, hooks, and Docker only after the public path is stable

Target by end of day: a fresh browser completes the exact video story.

### July 21: evidence, video, and submission

- adversarial and clean-room pass
- fix only blockers
- record and upload video
- finalize README and judge instructions
- verify repository access
- capture /feedback Session ID
- submit before 5:00 PM Pacific

## 11. Post-hackathon roadmap

### Version 0.2: local developer product

- local MCP broker
- reusable Codex plugin
- filesystem, Git, shell-command, and network adapters
- Docker distribution
- local encrypted policy and receipt store
- CLI and SDK

### Version 0.3: payments and service actions

- durable Stripe sandbox reconciliation and webhook-tested asynchronous flows
- payment-provider abstraction
- provider reconciliation
- merchant and invoice binding
- approval policies and spend templates

### Version 0.4: teams and enterprise

- organizations, roles, templates, and separation of duties
- identity-provider integration
- audit export
- policy packs
- retention controls
- regional deployment and observability
- Cedar evaluation behind PolicyEngine

### Version 0.5: portable cryptographic authority

- AgenticDID proof provider
- Midnight scoped-grant provider
- selective proof of authority
- privacy-preserving status
- signing-key rotation and recovery
- trusted-issuer inputs from DIDz

### Version 0.6: DIDzM ecosystem adapters

- HelixCTW concierge and data gateway
- RWAz stable resource and provenance
- pairwise identifiers
- private task memory and disclosure
- optional settlement and external receipt anchoring

### Version 1.0: production trust boundary

- independent security review
- threat model and abuse-case review
- formal provider contracts and reconciliation
- multi-region durable operation
- incident response and key recovery
- versioned compatibility and migration policy
- stable SDK, MCP, and container releases

## 12. Risk register

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Building too much | No coherent demo | Freeze P0, cut optional integrations |
| Relying on hooks | Agent can bypass claim | Keep providers only behind broker |
| Model variability | Demo instability | Prescribed task, deterministic tools, recorded fallback |
| Race in budgets | Core claim false | Atomic reservations and repeated concurrency tests |
| Output data leak | Approved action exposes too much | Result Policy and sanitizer before agent response |
| Logging secrets | Security failure | Synthetic canaries and privacy-log test |
| Stale or duplicate authority | Unauthorized execution | status resolution, version binding, nonce, idempotency |
| Provider timeout ambiguity | Double effect or wrong accounting | explicit pending state and reconciliation |
| Cryptographic overclaim | Judge distrust | evidence labels and exact boundary language |
| Chain integration consumes sprint | Core remains incomplete | keep DIDzM adapters deferred |
| Private repo inaccessible | Judges cannot test | share access early or make public before submission |
| Video upload delay | Invalid submission | record and upload before final hours |
| Generated media text error | Unprofessional public story | visually inspect every asset and retain exact copy |

## 13. Instructions to future Clara

Before each build session:

1. Read this document, PROJECT_DECISIONS.md, and the current Git status.
2. Verify /home/js/DIDzMonolith/taskFence_Ai is the Git root and canonical location.
3. Confirm the branch, remote, nested-repo boundary, and unrelated dirty files.
4. State the active phase and its gate to John.
5. Follow John's current task-specific instruction for installation, provisioning, commits, and pushes. The historical build gate adds no new restriction.

While building:

1. Work in build order. Do not start UI polish before the provider-spy denial test is green.
2. Use long, descriptive TypeScript names and small single-purpose functions.
3. Keep files and modules focused on one responsibility. Split large implementations into named, independently testable parts before they become difficult to debug.
4. Comment why each enforcement decision exists, especially around races, replay, output disclosure, and failure behavior.
5. Put every external implementation behind an interface.
6. Keep Ai parsing outside the deterministic evaluator.
7. Normalize units, currency, timestamps, identities, and provider arguments before policy.
8. Never give the agent a real provider client or secret.
9. Record a denial before returning it, but never leak protected existence or content in the reason.
10. Use provider spies to prove a denial prevented execution.
11. Treat the output gate as part of enforcement, not presentation.
12. Keep receipts minimal and signed.
13. Preserve every failing security test and fix the product instead of weakening the test.
14. Label each screen and README claim REAL, SIMULATED, STUB, PLANNED, or EXPERIMENTAL.
15. Record the Codex task, decisions, commit, tests, and new-versus-existing provenance continuously.

Before completing a phase:

1. Run formatting, lint, typecheck, unit, integration, and relevant adversarial tests.
2. Run Git diff checks and inspect for secrets.
3. Confirm no unrelated user work changed.
4. Update status and evidence.
5. Show John the result and the next gate.

Before release:

1. Test from a clean environment and private browser.
2. Verify every link and judge credential.
3. Confirm no live key, private URL, private prompt, or sensitive receipt is exposed.
4. Verify the video matches the actual build and status labels.
5. Confirm licensing and asset provenance.
6. Preserve a rollback deployment.
7. Follow John's current release and publishing instruction.

## 14. Penny note reconciliation

Penny's archived `ARCHITECTURE_INSTRUCTIONS_FOR_CLARA.md` has been read in full and remains an important historical reference.

### Adopted directly

- standalone repository and product
- HelixCTW-ready interfaces instead of code coupling
- broker as sole execution path
- fail closed
- ruthless truth in cryptographic claims
- denial-first, demo-legible story
- visible Codex collaboration and /feedback evidence
- one core package for the sprint
- provider interfaces
- direct-child-only delegation if shown
- green enforcement tests before feature claims
- one-click revoke
- 72-hour spine and explicit cut list

### Strengthened

- The broker now controls provider output as well as input.
- Static counters now use atomic reservations before execution.
- Replay protection separates idempotency from one-time context nonces.
- The current completed allowed-purchase receipt is signed rather than merely
  appended. Durable event or checkpoint signing remains roadmap work.
- Audit memory explicitly excludes raw prompts and unrestricted results.
- Derived state has a reconstruction test.
- Lifecycle adds draft, suspended, exhausted, and versioned terminal states.
- Truth labels use REAL, SIMULATED, STUB, PLANNED, and EXPERIMENTAL.

### Deferred from the hackathon critical path

- Midnight grant adapter
- real on-chain issue, spend, and revoke
- AgenticDID proof provider
- HelixCTW concierge implementation

These remain high-value roadmap integrations. They are not required for the standalone public demo to prove TaskFence's enforcement claim.

## 15. Locked submission-critical workflow

This was the approved submission sequence after the Ai voice experience. Its
current resolution is:

1. [x] Build the dramatic denial and bounded reconsideration presentation.
2. [x] Make the Authority Card and money, time, and scope meters visually exceptional.
3. [x] Connect TaskFence.me to the real OpenAI-plus-Stripe sandbox gateway for Buy an Item.
4. [x] Make the minimal signed allowed-purchase receipt and separate denial evidence feel like a satisfying proof artifact.
5. [ ] Record and verify the final demonstration.
6. [ ] Add secondary providers only if time remains. They are not submission blockers.

Visual direction: a premium spacecraft command panel with dark glass, restrained
cyan and amber illumination, legible instrument hierarchy, and red reserved for
real boundary interceptions. The styling must clarify authority and evidence,
not disguise DemoLand behavior as RealDeal execution.

The denial interaction must preserve these protocol truths:

- the original action remains denied evidence
- an Ai reconsideration request is advice with no authority effect
- execution pauses for an explicit user decision
- declining preserves the existing Fence and may continue the allowed action
- approving a change requires a separately identified replacement Fence
- the replacement action must be reevaluated before a provider can be called

Secondary providers are outside the submission-critical path until the public
OpenAI-plus-Stripe story is polished, verified, and recorded.

## 16. Definition of done, submission target

This is the release target, not a claim that every item is complete. TaskFence
is submission-ready only when:

- the public demo works in a fresh browser
- a real OpenAI agent completes the prescribed task through TaskFence
- a denied action provably never reaches the provider
- cumulative caps survive concurrency
- replay cannot duplicate an effect
- output disclosure blocks a forbidden field
- revocation stops the next action
- the minimal allowed-purchase receipt verifies, the separate denial evidence is accurately labeled, and protected test values are omitted
- state reconstruction succeeds
- all material capabilities carry honest evidence labels
- README and judge instructions are complete
- a clean tester can evaluate without rebuilding
- the video is under three minutes and publicly available
- repository access, license, Codex collaboration, new-versus-existing evidence, and /feedback Session ID satisfy the rules

Anything less is a prototype milestone, not the completed submission.
