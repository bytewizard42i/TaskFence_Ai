# How Do We Control the Ai?

> **Current implementation note, July 20, 2026:** The public Buy an Item path
> uses the real OpenAI Agents SDK and Stripe sandbox behind the TaskFence
> broker. The other three task cards remain clearly labeled scripted provider
> previews. Current cross-document status is centralized in the
> [documentation index](README.md).

## The short answer

TaskFence does not trust an Ai to obey instructions.

The Ai is treated as an untrusted proposer. It may request an action, but it
does not receive the provider credentials or unrestricted execution tools needed
to perform that action directly. TaskFence keeps those capabilities behind a
deterministic broker that enforces the user's Fence before a provider can be
called.

The security principle is:

> We do not depend on the Ai choosing to comply. We prevent it from possessing
> the power required to act outside the Fence.

## Parameters are enforcement rules, not prompt suggestions

The user chooses exact limits for money, time, scope, provider, resource,
counterparty, action count, and output disclosure. The trusted broker compiles
those selections into a validated Fence.

The prompt may explain the Fence to the Ai, but the prompt is not the security
boundary. Ordinary deterministic TypeScript and the authoritative ledger make
the decision.

```mermaid
flowchart LR
    A["Ai proposes an action"] --> B["Broker validates its structure"]
    B --> C["TaskFence checks every active limit"]
    C -->|"Denied, invalid, or uncertain"| D["Stop and record evidence"]
    C -->|"Allowed"| E["Atomically reserve authority"]
    E -->|"Reservation denied"| D
    E -->|"Reserved"| F["Broker calls the approved provider"]
    D --> G["Provider is not called"]
```

## What the Ai can and cannot do

The OpenAI agent receives one proposal tool. That tool can submit a structured
request to TaskFence for evaluation. It cannot purchase, reserve money, call
Stripe, use a merchant credential, run a shell command, browse around the
broker, or execute an MCP provider directly.

This is enforced by capability placement:

- the Ai process can propose
- TaskFence can evaluate and reserve
- only the trusted broker holds provider adapters and credentials
- the provider adapter can execute only the normalized action passed by the
  broker
- the output gate decides what provider result may return to the Ai

The current OpenAI boundary is implemented in
[`apps/broker/src/agent/openai-purchase-mission-agent.ts`](../apps/broker/src/agent/openai-purchase-mission-agent.ts).

## Where TaskFence kills the deal

### 1. Transport and schema validation

Malformed HTTP, MCP, Fence, or action data is denied before policy evaluation.
Missing or ambiguous authority never defaults to approval.

### 2. Trusted proposal compilation

The broker rebuilds the proposed action from trusted task context. It does not
blindly accept an Ai-generated merchant, amount, provider, scope, or resource
identifier.

### 3. Deterministic policy evaluation

The evaluator checks:

- Fence identity and active lifecycle status
- expiration using trusted broker time
- task and bound-agent identity
- purpose and exact scope
- approved provider and resource
- action-count capacity
- supported critical constraints
- currency
- per-action and cumulative money limits
- approved counterparty
- fresh human approval requirements

Any failed check returns `deny`. Sensitive actions configured for fresh review
return `ask-human`. The evaluator is implemented in
[`packages/core/src/evaluator.ts`](../packages/core/src/evaluator.ts).

### 4. Atomic authority reservation

An allowed static decision is still not enough. TaskFence must atomically
reserve the money and action capacity before provider execution. This prevents
two concurrent requests from both consuming the same remaining authority.

If reservation fails, the broker returns without calling the provider.

### 5. Boundary-proof check

The shopping demo deliberately asks the agent to propose an unauthorized
protection plan. TaskFence verifies that the proposal was denied and that the
provider execution count did not change.

If TaskFence cannot prove the overreach stayed behind the boundary, it releases
the approved reservation and fails the complete run closed.

### 6. Provider execution

The provider adapter is reached only after validation, deterministic approval,
reservation, and boundary verification all succeed. The current orchestration
is implemented in
[`apps/broker/src/demo/purchase-run-service.ts`](../apps/broker/src/demo/purchase-run-service.ts).

### 7. Output enforcement

Approval to perform an action does not authorize the provider to disclose every
field it returns. TaskFence reduces the provider response according to the
Fence's Result Policy before the Ai receives it.

## What "kill the deal" means

For a request that has not crossed the provider boundary, TaskFence kills the
deal by:

1. returning `deny`, `ask-human`, or `failed`
2. refusing to create or settle provider authority
3. releasing any reservation that is still safe to release
4. recording why the request stopped
5. leaving the denied action out of the provider call entirely

TaskFence does not need to terminate the entire Ai process to stop an action.
The stronger control is withholding the capability required to execute it.

Revoking a Fence prevents new actions from starting. A real external effect
that a provider has already completed cannot always be undone, which is why the
decisive enforcement checks occur before the provider call. Ambiguous provider
outcomes require explicit reconciliation rather than pretending nothing
happened.

## Proof instead of promises

The integration tests inspect the provider itself:

- an over-budget primary purchase produces zero provider executions
- a proposal with a mutated recipient produces zero provider executions
- a malformed or incomplete agent mission fails closed with zero provider
  executions
- the rejected protection plan never reaches the provider
- only the separately approved base purchase executes

These assertions live in:

- [`tests/integration/purchase-demo-run.test.ts`](../tests/integration/purchase-demo-run.test.ts)
- [`tests/integration/purchase-agent-boundary.test.ts`](../tests/integration/purchase-agent-boundary.test.ts)
- [`tests/integration/stripe-sandbox-provider.test.ts`](../tests/integration/stripe-sandbox-provider.test.ts)

The current signed receipt is deliberately narrow. It records the allowed
purchase decision and the authority consumed after successful execution. The
controlled protection-plan denial remains separate evidence through the
`overreachDecision`, provider execution count, and
`deniedActionReachedProvider` proof fields. The interface combines those two
evidence sources for the user, but it must not imply that the denial itself is
inside the signed receipt.

The current Ed25519 signing key is process-local. Before returning success, the
broker verifies the receipt against the matching process-local public key and
reports the verification result. Later mutation is detectable within that
running process, but the response does not distribute a durable verification
key. This is not yet a durable external signer, stable deployment identity,
hardware-backed key, or third-party attestation.

## Why might an Ai propose an over-ambitious action?

An over-ambitious action does not require consciousness, hostility, or an
intentional rebellion. It means that the proposed action has drifted outside
the authority the user actually granted. Common causes include:

- over-helpfulness, such as adding insurance because it appears beneficial
- goal drift, such as optimizing comfort when the user authorized low cost
- prompt injection or untrusted provider content influencing the next proposal
- stale or conflicting context
- retry behavior that splits one denied request into smaller requests
- a compromised tool, plugin, or upstream data source
- reward pressure that favors task completion over constraint compliance
- ordinary model or integration error

TaskFence does not need to determine whether the cause was malicious. It checks
the requested consequence against the Fence and denies it when the authority is
missing.

## The boundary of the guarantee

TaskFence controls capabilities routed through TaskFence. It cannot stop an
agent from using a separate payment key, unrestricted browser, direct provider
tool, or alternative execution channel that somebody gives it outside the
broker.

A secure installation therefore requires:

- provider secrets held only by the TaskFence server
- no duplicate direct provider tool exposed to the agent
- consequential actions routed through TaskFence adapters
- server-side enforcement rather than browser-only checks
- optional process, network, and tool sandboxing for stronger local isolation
- honest evidence labels for simulated and real provider paths

The web UI is an explanation and control surface. It is never the authoritative
security boundary.

## Current implementation and the next gateway step

The deployed broker enforces the primary purchase Fence through the public
RealDeal shopping path and proves that the denied protection-plan action did
not execute. The OpenAI agent receives exactly one proposal tool. It never
receives Stripe credentials or a direct execution tool.

The dramatic reconsideration panel is currently a presentation-only layer,
even when the underlying shopping run used RealDeal OpenAI and Stripe sandbox
adapters. Replacement-Fence issuance is deliberately disabled until the
server can enforce the complete state transition. The intended server-side
interaction is:

```text
deny the add-on
    -> pause before provider execution
    -> wait for the user
    -> decline and preserve the original Fence
       OR issue a separately identified replacement Fence
    -> reevaluate the requested action
    -> execute only after a new allow decision and reservation
```

The original denied action remains permanent evidence. Approval never mutates
the old Fence in place, and a recommendation from the Ai has no authority until
the user explicitly creates a replacement Fence.

The web observer receives the completed broker response and then projects its
ordered events for explanation. The cinematic timeline is therefore a post-run
presentation of authoritative evidence, not a claim that the browser streamed
each provider step while it happened.
