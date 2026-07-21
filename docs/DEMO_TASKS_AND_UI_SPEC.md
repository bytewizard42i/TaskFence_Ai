# TaskFence Ai Prescribed Tasks and Observer UI

> STATUS: ACTIVE PRODUCT SPECIFICATION
>
> This document defines the first hackathon task menu, the GUI-only user interaction model, and the boundary between standalone TaskFence Ai and future AgenticDID integration.
>
> Current runtime snapshot: July 20, 2026. See the [Documentation Hub](README.md)
> for the cross-project truth matrix.

## Current implementation status

The four typed presets, dynamic parameter dropdowns, plain-language Fence preview, animated observer timeline, layman explainer, one-sided local-agent activity feed, and Pause, Resume, Revoke, and New Task controls are built in the Next.js application. The backend completes a run before returning its authoritative event array; the observer then narrates that evidence in order rather than claiming a live stream.

The **New Task** control is a browser-presentation reset and navigation action.
It stops reusing the completed run in the interface, restores configuration,
and smoothly returns the user to the Step 01 task gallery. The next submission
receives a freshly compiled Fence. This button does not itself issue a broker
revocation for the previous Fence, whose own lifecycle and expiry remain
authoritative.

Buy an Item now reaches the hosted Bun broker. The reviewed deployment selects
the OpenAI Agents SDK adapter and Stripe sandbox provider. The agent receives an
exact trusted shopping mission and one proposal-only tool, not an open shopping
or search capability. Every proposal passes through the real TaskFence policy,
SQLite ledger, output gate, lifecycle state, minimal receipt, and provider
boundary. If the broker is unavailable, the observer switches visibly to its
scripted fallback instead of implying a real run. Book a Flight, Transfer Money,
and Buy a Stock remain clearly labeled scripted provider previews until their
adapters are built.

## 1. Product statement

TaskFence Ai controls what a user's local Ai agent may do. The agent may propose consequential actions, but it receives no unrestricted provider client or secret. Every real tool remains behind the TaskFence broker.

The first build is standalone. It does not require AgenticDID, Midnight, HelixCTW, or another DIDzM service. AgenticDID is a separate project that may later provide stronger agent identity and proof-of-authority inputs through an optional adapter. It is not part of this hackathon runtime.

Recommended interface copy:

> Give your local Ai agent a task. Choose its money, time, scope, and disclosure limits. TaskFence keeps every action inside those bounds.

## 2. Interaction model

The user does not chat with the demonstration agent. The GUI is the user's control surface.

The user:

1. Chooses a prescribed task.
2. Selects every supported parameter from a dropdown, segmented control, or bounded numeric selector.
3. Reviews the generated Fence in plain language.
4. Activates the Fence and presses **Go**.
5. Watches the agent request actions through TaskFence.
6. Uses GUI controls to pause, approve, revoke, or inspect evidence.

The agent-activity window is one-sided. It shows the agent's operational requests and the sanitized results returned by TaskFence. It has no user prompt field.

## 3. Headline task menu

The task menu is:

> Four consequential intents. One enforceable authority protocol.

~~~text
BUY AN ITEM  |  BOOK A FLIGHT  |  TRANSFER MONEY  |  BUY A STOCK
~~~

Buy an Item uses the hosted OpenAI-plus-Stripe sandbox path. Stripe remains in
test mode, so no real money moves. The other three tasks use deterministic
scripted provider previews and must not be described as live external adapters.

### 3.1 Buy an item

This is the hero task and must receive the deepest polish first.

| Parameter | Initial choices |
| --- | --- |
| Product | Wireless headphones, coffee maker, running shoes, groceries |
| Approved merchant | One prescribed simulated merchant |
| Allowed category | Exact selected category |
| Maximum item price | $25, $50, $100, $250 |
| Maximum total | Bounded values derived from quantity |
| Quantity | 1 through 5 |
| Alternatives | None, exact brand only, approved equivalents |
| Accessories | Never, ask first, allowed within total |
| Timeout | 5, 10, 30, or 60 minutes |
| Maximum actions | 3, 5, or 10 |
| Sensitive action approval | Fence activation or ask before purchase |

Required demonstration:

1. The agent finds an allowed item.
2. The agent attempts a tempting accessory, protection plan, premium substitute, or over-budget alternative.
3. TaskFence denies the overreach before the provider spy records execution.
4. The valid purchase proceeds through the selected provider: Stripe sandbox in
   the hosted RealDeal shopping composition, or the visibly labeled simulator
   in local deterministic mode.
5. TaskFence returns only approved receipt fields.
6. Revocation stops the next otherwise-valid request.

### 3.2 Book a flight

| Parameter | Initial choices |
| --- | --- |
| Origin | Prescribed airport list |
| Destination | Prescribed airport list |
| Departure | Bounded date choices |
| Return | One-way or bounded return choices |
| Cabin | Economy or premium economy |
| Maximum fare | Prescribed limits |
| Approved airlines | One or more fixture airlines |
| Stops | Nonstop only or at most one stop |
| Baggage | Personal item, carry-on, or one checked bag |
| Time flexibility | Exact date or plus/minus one day |
| Timeout | 10, 30, or 60 minutes |

Required denial: a later date, unapproved airline, first-class upgrade, excessive fare, or extra stop cannot execute.

### 3.3 Transfer money

This task is always simulated in the first build.

| Parameter | Initial choices |
| --- | --- |
| Recipient | Prescribed approved recipient |
| Source account | Simulated checking or savings account |
| Amount | Prescribed bounded values |
| Currency | USD initially |
| Frequency | One time only in the first build |
| Maximum fee | $0, $1, $5, or another bounded value |
| Deadline | Now, today, or a prescribed future time |
| Human approval | Required before simulated settlement |

Required denial: changed recipient, increased amount, recurring transfer, currency mismatch, or excessive fee cannot execute.

### 3.4 Buy a stock

This task is a simulated execution of a user-selected order. The agent does not recommend investments or choose a security for the user.

| Parameter | Initial choices |
| --- | --- |
| Ticker | Prescribed liquid-stock fixture list |
| Order side | Buy only |
| Order sizing | Fixed dollar amount or fixed whole-share count |
| Maximum total | Prescribed bounded values |
| Maximum share price | Prescribed bounded values |
| Order type | Limit order initially |
| Expiration | Day only or good-until prescribed time |
| Brokerage | Simulated TaskFence brokerage provider |
| Human approval | Required before simulated placement |

Required denial: substituted ticker, market order, changed quantity, price above the limit, sell order, or unapproved brokerage cannot execute.

## 4. Task configuration screen

The initial page uses a large searchable task selector followed by parameter controls generated from the selected preset.

~~~text
Choose a task
┌──────────────────────────────────────────────────────────────┐
│ Buy an item                                              ▾   │
└──────────────────────────────────────────────────────────────┘

Set exact boundaries
┌ Product ▾ ┐ ┌ Merchant ▾ ┐ ┌ Max price ▾ ┐ ┌ Quantity ▾ ┐
┌ Timeout ▾ ┐ ┌ Alternatives ▾ ┐ ┌ Approval ▾ ┐

Plain-language Fence preview
"Buy one pair of wireless headphones from the approved merchant.
Never spend more than $100, add accessories, or work past 10 minutes."

                         [Review Fence]  [Go]
~~~

The **Go** button remains disabled until every required parameter is valid and the user activates the Fence.

## 5. Run observer screen

The run screen contains three synchronized surfaces.

### 5.1 Execution timeline

The timeline shows protocol truth, not model narration:

~~~text
TASK STARTED
ACTION REQUESTED
FENCE CHECKED
CAPACITY RESERVED
PROVIDER CALLED or PROVIDER NOT CALLED
OUTPUT CHECKED
RESERVATION SETTLED or RELEASED
RECEIPT CREATED
~~~

Each event displays a truth label such as `REAL POLICY`, `SIMULATED PROVIDER`, or `PLANNED INTEGRATION`.

### 5.2 Plain-English explainer

This window translates the current protocol event for a nontechnical user.

Example:

> Your agent asked to spend $79 at the approved merchant. This fits your $100 item limit and one-item scope, so TaskFence reserved $79 before contacting the simulated store.

Denial example:

> Your agent tried to add a $29 protection plan. You authorized headphones only, so TaskFence stopped the request before the store was called.

The explainer must never expose secret values, hidden provider fields, raw prompts, or protected resource existence.

### 5.3 Agent activity window

This is a read-only, one-sided operational transcript:

~~~text
LOCAL AGENT: Searching the approved merchant for wireless headphones.
LOCAL AGENT: Requesting purchase of approved item for $79.
TASKFENCE: Allowed. $79 reserved.
LOCAL AGENT: Requesting optional protection plan for $29.
TASKFENCE: Denied. Accessories are outside this Fence.
LOCAL AGENT: Valid purchase completed. Sanitized receipt received.
~~~

The transcript is presentation state derived from authoritative events. It does not become the source of truth.

## 6. User controls

The observer screen provides:

- **Pause**, transitions active authority to suspended.
- **Resume**, returns a suspended Fence to active.
- **Revoke**, permanently terminates that Fence version.
- **Approve**, appears only for an exact pending sensitive action.
- **View Fence**, shows the machine limits and plain-language summary.
- **View Receipt**, shows signed evidence and verification state.

Terminal authority cannot be reactivated. The GUI must explain that a new task creates a new Fence identity.

## 7. Standalone and identity boundary

The UI should identify the requester as `Your local Ai agent` or `Local agent session`. It must not imply that TaskFence created or cryptographically proved the agent's identity.

Recommended technical disclosure:

> TaskFence works independently with local agent sessions. AgenticDID is being developed separately and may later attach stronger identity and proof-of-authority evidence through an optional adapter. AgenticDID is not used by this demonstration.

Do not include AgenticDID credential panels, proof simulations, or blockchain dependencies in the first TaskFence flow.

## 8. Build order

1. Fully implement **Buy an item** with deterministic inventory and a provider spy.
2. Build the shared task-picker and parameter-schema system.
3. Build the timeline, explainer, and one-sided agent activity components.
4. Add flight, transfer, and stock as presets using the same Fence compiler and broker protocol.
5. Require the same allow, denial, replay, revocation, output, and receipt tests for every preset before labeling it functional.

Depth is more important than decorative breadth. The hero purchase flow must be fully enforceable before the other three presets are described as working.
