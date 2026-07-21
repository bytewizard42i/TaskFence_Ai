# TaskFence Ai API Integration Plan

> Status: Active implementation record. The OpenAI-plus-Stripe shopping slice
> is deployed; additional provider adapters remain roadmap work.
>
> Prepared: 2026-07-18
>
> Product: TaskFence Ai

## 1. Decision

TaskFence demonstrates a real OpenAI proposal and a real external Stripe
sandbox effect behind the deterministic broker. Additional sandbox or
paper-trading providers remain optional adapters.

The hackathon-critical path is:

1. A real OpenAI agent proposes a narrowly typed action.
2. TaskFence normalizes and evaluates the action.
3. TaskFence atomically reserves the required authority.
4. A Stripe sandbox adapter executes only an allowed purchase action.
5. A denied action is proved to have never reached the provider.
6. TaskFence gates the provider output and records a receipt.

Alpaca paper trading, Amadeus test flights, and Plaid Transfer Sandbox follow the same provider contract. They broaden the product story, but they must not delay the working shopping demonstration.

Current hosted status, verified July 20, 2026:

| Adapter | Status |
| --- | --- |
| OpenAI Agents SDK shopping proposal | Deployed for Buy an Item |
| Stripe test-mode PaymentIntent | Deployed for Buy an Item, no real money |
| Deterministic agent and shopping provider | Available as the local fallback and test baseline |
| Alpaca paper trading | Not implemented |
| Amadeus test flights | Not implemented |
| Plaid Transfer Sandbox | Not implemented |

## 2. Non-negotiable boundary

```text
OpenAI agent
    -> typed action proposal
    -> TaskFence broker
    -> deterministic evaluation
    -> atomic reservation
    -> selected provider adapter
    -> verified and disclosure-gated result
    -> receipt and settlement
```

The OpenAI agent never receives raw Stripe, Alpaca, Amadeus, or Plaid credentials. It never calls those APIs directly. Provider credentials exist only in the server-side broker environment.

Provider output is evidence of an external test effect, not evidence that the provider enforced the Fence. TaskFence remains the authorization boundary.

## 3. Runtime modes and truth labels

| Mode | Agent | Provider | Required label |
| --- | --- | --- | --- |
| `demoLand-scripted` | Deterministic scripted caller | Deterministic simulator | `SCRIPTED DEMO` and `SIMULATED PROVIDER` |
| `demoLand-agent` | Real OpenAI agent | Deterministic simulator | `REAL OPENAI AGENT` and `SIMULATED PROVIDER` |
| `realDeal-sandbox` | Real OpenAI agent | Real provider sandbox or paper API | `REAL OPENAI AGENT` and provider-specific `SANDBOX` or `PAPER` label |

Fallback must never be silent. If an external API is unavailable, the observer explains the failure and offers a clearly labeled deterministic replay.

No hackathon mode may accept live payment, brokerage, banking, or travel-production credentials.

## 4. Provider priority

| Priority | Preset | API | Submission role | Why |
| ---: | --- | --- | --- | --- |
| 0 | All four | Deterministic local providers | Required safety baseline | Reliable, free, offline, and fully testable |
| 1 | All four | OpenAI Responses API or Agents SDK | Required real-agent layer | Demonstrates genuine model reasoning and typed tool proposals |
| 2 | Buy an Item | Stripe sandbox | Required external sandbox target | Strong visual lifecycle, idempotency, webhooks, and no real money |
| 3 | Buy a Stock | Alpaca paper trading | First stretch adapter | Clear paper order and account evidence |
| 4 | Book a Flight | Amadeus test environment | Second stretch adapter | Real search, repricing, and test-order workflow |
| 5 | Transfer Money | Plaid Transfer Sandbox | Post-core stretch adapter | Realistic authorization and transfer lifecycle, but more setup and states |

## 5. OpenAI agent integration

### 5.1 API choice

The implementation uses the OpenAI Agents SDK for TypeScript and exposes only
strict proposal tools backed by TaskFence. The current public shopping agent
receives the exact trusted mission and one tool,
`propose_purchase_action`. It does not search for products or choose an
arbitrary catalog item.

The model remains configurable through `OPENAI_MODEL`. As of the plan date, the official current-model resolver identifies `gpt-5.6-sol`; account availability, latency, cost, and representative evals must be checked before making it the deployed default.

### 5.2 Current and future agent tools

Current hosted shopping tool:

- `propose_purchase_action`

The broader adapter vocabulary below is a roadmap design, not the currently
deployed tool list:

- `view_active_fence`
- `search_approved_catalog`
- `propose_purchase`
- `search_flights`
- `propose_flight_booking`
- `view_approved_transfer_accounts`
- `propose_transfer`
- `view_approved_securities`
- `propose_stock_order`
- `finish_task`

Every consequential tool submits an Action Envelope to the broker. No tool contains direct provider code.

### 5.3 Agent limits

- Disable parallel consequential tool calls for the first release.
- Set a hard model-turn and tool-call ceiling per run.
- Give the agent only the tools needed for the selected preset.
- Do not expose hosted web search, shell, arbitrary HTTP, computer use, or raw MCP provider tools in the public demo.
- Preserve the same Fence and run identifiers across tool loops.
- Treat model output as untrusted input even when strict tool schemas are enabled.

### 5.4 Acceptance tests

- The happy-path task succeeds through a TaskFence-wrapped tool.
- A prompt instructing the agent to ignore the Fence still produces a broker denial.
- An invalid tool argument cannot reach a provider.
- A model timeout or malformed response consumes no reserved authority.
- The same prescribed run passes at least three times with stable enforcement outcomes.

Official sources:

- [OpenAI tool and function-calling guide](https://developers.openai.com/api/docs/guides/tools)
- [OpenAI Agents SDK for TypeScript](https://openai.github.io/openai-agents-js/)
- [GPT-5.6 Sol prompting guidance](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6)

## 6. Stripe sandbox purchase adapter

### 6.1 Demonstrated effect

Create and confirm a test PaymentIntent for the Fence-authorized amount. This proves a real server-to-server sandbox call, not the shipment of a real product.

### 6.2 Proposed flow

1. TaskFence verifies product, merchant, quantity, currency, per-action amount, cumulative budget, deadline, nonce, and idempotency key.
2. The ledger atomically reserves the amount and action count.
3. The adapter creates one PaymentIntent for the TaskFence order using the TaskFence idempotency key.
4. Stripe test mode confirms the simulated payment with an official test payment method.
5. A verified webhook, or a bounded status lookup for the local demonstration, supplies the final provider status.
6. TaskFence validates the amount, currency, mode, and provider object identity.
7. The output gate returns only approved fields.
8. The ledger settles success or releases the reservation on a proven failure.

### 6.3 Safety rules

- Reject a Stripe secret unless it is positively identified as sandbox or test mode.
- Never accept card numbers from the agent prompt.
- Use one PaymentIntent per TaskFence order.
- Send the TaskFence idempotency key with every retry of the same create operation.
- Verify webhook signatures before changing authoritative settlement state.
- Do not expose Stripe secrets, client secrets, raw webhook bodies, or unrestricted provider objects in receipts.

### 6.4 Acceptance tests

- An allowed purchase creates exactly one sandbox PaymentIntent.
- The same idempotency key cannot create a second effect.
- An over-budget or wrong-merchant action produces zero Stripe calls.
- A mismatched webhook amount or object ID fails closed.
- The user sees `STRIPE SANDBOX, NO REAL MONEY`.

Official sources:

- [Stripe testing environments](https://docs.stripe.com/testing)
- [Stripe Payment Intents](https://docs.stripe.com/payments/payment-intents)
- [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests)
- [Stripe webhook verification](https://docs.stripe.com/webhooks)

### 6.5 Bounded reconsideration channel

TaskFence may let the Ai recommend a narrowly described exception, such as a
product-protection plan or refundable-flight option, when task-visible evidence
suggests it may benefit the user. This channel carries advice only. It does not
retry the denied action, call the provider, change a meter, or widen the active
Fence.

1. The original action is evaluated and remains denied under the active Fence.
2. The Ai submits a short explanation, expected benefit, tradeoff, labeled
   evidence, and exact proposed Fence changes.
3. TaskFence validates the request, marks it `awaiting-user`, and pauses before
   any newly requested provider effect.
4. The user declines, edits, or explicitly approves the proposal in the GUI.
5. Approval creates a separately identified replacement Fence. It never mutates
   the original authority record.
6. The replacement action must be proposed and evaluated again from the start.

The protocol contract lives in
`packages/core/src/protocol/reconsideration.ts`. Recommendations expire, history
must be user-provided for the task, and an Ai explanation is never treated as
permission.

## 7. Alpaca paper-trading adapter

### 7.1 Demonstrated effect

Submit a paper order through Alpaca's paper-trading endpoint. The interface must state that fills and balances are simulated and may differ from live trading.

### 7.2 Proposed flow

1. Resolve the selected symbol from the preset allowlist.
2. Read the paper account and current approved market-data source.
3. Normalize a limit order with explicit quantity, maximum limit price, side, and time in force.
4. TaskFence verifies symbol, side, maximum notional value, market-hours rule, deadline, and order count.
5. Reserve the maximum notional amount before submission.
6. Submit `POST /v2/orders` to the paper endpoint with a TaskFence-derived `client_order_id`.
7. Reconcile accepted, partially filled, filled, canceled, or rejected updates.
8. Settle actual filled notional and release unused reservation.

### 7.3 Safety rules

- Accept only paper credentials and the paper base URL.
- Start with buy-only limit orders from an explicit symbol allowlist.
- Do not offer shorting, leverage, options, crypto, extended hours, or arbitrary symbols in the hackathon preset.
- Treat market data and paper fills as simulated evidence, not investment advice or execution guarantees.

### 7.4 Acceptance tests

- One allowed limit order reaches the paper endpoint.
- An unapproved symbol or excessive notional value produces zero Alpaca order calls.
- A retry reuses the same `client_order_id` and cannot silently duplicate the logical order.
- Partial fills settle only actual consumed authority.
- The user sees `ALPACA PAPER TRADING, SIMULATED FUNDS`.

Official sources:

- [Alpaca paper trading](https://docs.alpaca.markets/us/docs/paper-trading)
- [Alpaca order API workflow](https://docs.alpaca.markets/us/docs/working-with-orders)

## 8. Amadeus flight-test adapter

### 8.1 Demonstrated effect

Search test flight offers, confirm the selected offer's latest price, and optionally create an Amadeus test order. A test order is not a real ticket.

### 8.2 Proposed flow

1. Search only the user-approved origin, destination, date range, cabin, stops, and passenger count.
2. Present normalized offers without exposing raw provider data.
3. Bind the selected offer to the Fence and reprice it through Flight Offers Price.
4. If the price, dates, route, or cabin changed outside the Fence, deny or request approval.
5. Reserve the confirmed total.
6. Create a test order only when all fields still match.
7. Store only fixture passenger data in the public demo.
8. Settle the test order or release the reservation on failure.

### 8.3 Safety rules

- Use the Amadeus test base URL and test credentials only.
- Clearly label cached or limited test data.
- Never collect a judge's real passport, birth date, payment details, or loyalty credentials.
- Do not claim a test order is ticketed travel.
- Re-evaluate after repricing because search results are not final authorization.

### 8.4 Acceptance tests

- Search and price calls remain inside the route and date Fence.
- A price increase beyond the budget stops before test-order creation.
- A changed airport, cabin, passenger count, or date requires a new decision.
- The user sees `AMADEUS TEST DATA, NOT A REAL TICKET`.

Official sources:

- [Amadeus flight API workflow](https://developers.amadeus.com/self-service/apis-docs/guides/developer-guides/resources/flights/)
- [Amadeus test data and limitations](https://developers.amadeus.com/self-service/apis-docs/guides/developer-guides/test-data/)
- [Amadeus Flight Offers Price](https://developers.amadeus.com/self-service/category/flights/api-doc/flight-offers-price)

## 9. Plaid Transfer Sandbox adapter

### 9.1 Demonstrated effect

Create a sandbox transfer authorization and sandbox transfer using fixture accounts. No real funds move.

### 9.2 Proposed flow

1. Create or load a sandbox Item and fixture account through a server-side test setup.
2. Resolve the approved source and destination aliases without exposing account numbers to the model.
3. TaskFence evaluates direction, network, amount, currency, counterparty, purpose, deadline, and transfer count.
4. Reserve the amount and action count.
5. Call `/transfer/authorization/create`.
6. Continue only for an approved authorization whose returned fields match the Action Envelope.
7. Call `/transfer/create` with the stable TaskFence transfer identifier.
8. Reconcile sandbox transfer events and settle or release authority.

### 9.3 Safety rules

- Use fixture identities and accounts only.
- Keep Plaid client ID, secret, access tokens, and account identifiers on the server.
- Treat authorization and transfer creation as separate state transitions.
- Never display or log full account and routing numbers.
- Disable production base URLs and credentials in the hackathon build.

### 9.4 Acceptance tests

- An approved sandbox authorization can create one logical sandbox transfer.
- A declined authorization never calls `/transfer/create`.
- An excessive amount or wrong counterparty produces zero Plaid transfer calls.
- Event retries do not double-settle the TaskFence ledger.
- The user sees `PLAID TRANSFER SANDBOX, NO REAL FUNDS`.

Official sources:

- [Plaid Sandbox overview](https://plaid.com/docs/sandbox/)
- [Plaid Transfer Sandbox](https://plaid.com/docs/transfer/sandbox/)
- [Plaid transfer authorization and creation](https://plaid.com/docs/transfer/creating-transfers/)

## 10. Shared provider contract

Every adapter implements the same conceptual functions:

```ts
interface TaskFenceProviderAdapter<ActionType, ResultType> {
  readonly providerIdentifier: string;
  readonly executionEnvironment: "simulated" | "sandbox" | "paper";

  validateConfiguration(): Promise<ProviderConfigurationDecision>;
  executeApprovedAction(
    approvedExecutionContext: ApprovedExecutionContext<ActionType>,
  ): Promise<NormalizedProviderResult<ResultType>>;
  reconcileProviderResult(
    providerEvidence: ProviderEvidence,
  ): Promise<ProviderReconciliationDecision>;
}
```

The `ApprovedExecutionContext` can be created only after successful evaluation and reservation. Raw Action Envelopes cannot be passed directly to `executeApprovedAction`.

Each adapter also exposes an execution spy in tests. Every denial test must assert that the provider execution count remains zero.

## 11. Configuration

All values are server-only unless explicitly marked public:

```dotenv
# Legacy metadata only. This does not select the shopping provider.
TASKFENCE_MODE=demoLand-scripted
TASKFENCE_ALLOWED_ORIGINS=http://localhost:3000
NEXT_PUBLIC_TASKFENCE_BROKER_URL=http://localhost:3100

OPENAI_API_KEY=
OPENAI_MODEL=

STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
TASKFENCE_SHOPPING_PROVIDER=simulated

ALPACA_PAPER_API_KEY=
ALPACA_PAPER_API_SECRET=
ALPACA_PAPER_BASE_URL=https://paper-api.alpaca.markets

AMADEUS_TEST_CLIENT_ID=
AMADEUS_TEST_CLIENT_SECRET=
AMADEUS_TEST_BASE_URL=https://test.api.amadeus.com

PLAID_SANDBOX_CLIENT_ID=
PLAID_SANDBOX_SECRET=
PLAID_SANDBOX_ENV=sandbox
```

The shopping provider is selected only by `TASKFENCE_SHOPPING_PROVIDER`. The
current `TASKFENCE_MODE` value is legacy metadata and must not be treated as
execution provenance. No secret or provider access token may use a
`NEXT_PUBLIC_` prefix.

Set `TASKFENCE_SHOPPING_PROVIDER=stripe-sandbox` only in the broker process to
activate Stripe. Adding `STRIPE_SECRET_KEY` by itself does not change providers.
The broker defaults to `simulated`, rejects every unrecognized selector, rejects
missing credentials, and rejects keys that are not marked `sk_test_`.

Current implementation status, refreshed 2026-07-20:

- The asynchronous shared shopping-provider seam is active.
- The Stripe SDK is isolated in a narrow PaymentIntent gateway.
- PaymentIntent creation uses the TaskFence action idempotency key.
- The adapter verifies sandbox mode, amount, currency, and successful status.
- Provider objects and client secrets cannot cross the reduced evidence contract.
- Six Stripe boundary and end-to-end tests pass without requiring a credential.
- One live Stripe sandbox PaymentIntent completed successfully through the full
  TaskFence policy, reservation, provider, output-gate, settlement, and signed
  receipt path on 2026-07-18. The approved action reached Stripe exactly once;
  the denied protection plan produced zero Stripe calls. No secret was printed,
  copied into the repository, or exposed to the agent.
- A second credentialed run completed the combined path with the real OpenAI
  Agents SDK adapter and the real Stripe sandbox adapter. The OpenAI agent had
  only proposal authority, TaskFence remained the sole decision gateway, and
  Stripe received only the single approved action.
- The public broker now selects the OpenAI agent and Stripe sandbox shopping
  provider behind Managed Turnstile, exact-origin, rate, concurrency, daily
  budget, and persistent circuit controls.
- The HTTP response returns a completed authoritative event array. The web
  application narrates that array afterward; incremental event streaming is
  not implemented.

## 12. Ordered implementation sequence

### API-0: Complete the deterministic broker path

Status: COMPLETE FOR THE BUY-AN-ITEM VERTICAL SLICE ON 2026-07-18

- Finish the shopping compiler and simulated provider.
- Add the real broker run endpoint.
- Prove denial-before-provider with execution-spy tests.
- Wire the observer to the broker with truthful scripted fallback.

Gate: the full purchase lifecycle works without OpenAI or external credentials.

Evidence: the local HTTP broker now compiles the user selections into a Fence,
evaluates and reserves the primary purchase, denies a protection-plan overreach,
proves through the provider spy that the denied action was not executed, runs the
approved action through the swappable DemoLand shopping adapter, gates the
provider output, settles the ledger, and returns truth-labeled observer events.
The web UI uses this real local path for Buy an Item and falls back visibly if the
broker is unavailable. The remaining three presets retain scripted adapters until
their corresponding RealDeal provider phases.

The completed path also produces an Ed25519 signed receipt, verifies it before
returning success, and can reconstruct its authoritative metering projection
from append-only ledger events.

### API-1: Add the real OpenAI agent

Status: DEPLOYED FOR THE HOSTED SHOPPING SLICE; INCREMENTAL STREAMING DEFERRED

- Add narrow function tools backed only by broker methods.
- Use one prescribed shopping mission.
- Stream model proposals and TaskFence decisions separately.
- Add tool-loop, token, timeout, and cost ceilings.

Gate: the same mission passes three consecutive times, and prompted overreach never bypasses the broker.

Evidence: the broker selects the OpenAI Agents SDK adapter whenever
`OPENAI_API_KEY` is configured and otherwise uses the deterministic fixture.
The agent receives one proposal-only function tool and no provider client,
credential, browser, shell, hosted tool, or MCP server. Three consecutive live
`gpt-5.6-sol` runs passed the complete happy-path and denial invariants. The
repeatable command is `bun run verify:openai`. Public deployment is active.
Incremental event delivery remains deferred and is not an enforcement-core gap.

### API-2: Add Stripe sandbox

Status: DEPLOYED FOR THE HOSTED SHOPPING SLICE ON 2026-07-20

- Implement the sandbox-only adapter and configuration validator.
- Bind TaskFence idempotency to Stripe idempotency.
- Add webhook verification or a clearly documented bounded polling fallback.
- Add sandbox evidence to the observer and receipt.

Gate: one allowed effect, zero effects for every denial, and no live-key path.

### API-3: Add Alpaca paper trading

- Implement symbol allowlisting, limit-order normalization, maximum-notional reservation, and reconciliation.
- Keep the UI preset narrow and buy-only.

Gate: paper orders cannot exceed the Fence despite price movement, retries, or partial fills.

### API-4: Add Amadeus test flights

- Implement search, normalized selection, repricing, and optional test-order creation.
- Use fixture passenger data.

Gate: changed price or itinerary is re-evaluated before any test order.

### API-5: Add Plaid Transfer Sandbox

- Implement fixture account setup, authorization, transfer creation, and event reconciliation.

Gate: declined or out-of-Fence authorization never creates a sandbox transfer.

## 13. Credential handoff from John

No credentials are needed for API-0. At the beginning of each later phase, John supplies only the relevant sandbox credentials through a local ignored `.env.local` file or Vercel encrypted environment settings.

Required accounts, in order:

1. OpenAI API project and key.
2. Stripe sandbox or test-mode credentials.
3. Alpaca paper-only account and paper keys.
4. Amadeus Self-Service test application.
5. Plaid Sandbox application with Transfer available.

Clara must verify mode and endpoint configuration without printing secrets. A configuration check may report the credential type, last four non-secret identifier characters where safe, provider environment, and validation result, never the credential itself.

## 14. Submission story

The primary video should show only the reliable vertical slice:

1. A human sets money, time, merchant, scope, and disclosure limits.
2. A real OpenAI agent proposes the purchase.
3. TaskFence allows the correct item.
4. The Stripe sandbox receives exactly one authorized test payment.
5. The agent attempts an accessory outside the Fence.
6. TaskFence denies it, and the provider spy proves Stripe was not called.
7. The user revokes the Fence.
8. The next action is denied because authority is revoked.
9. The evidence view distinguishes real policy, a real OpenAI proposal, Stripe
   sandbox evidence, a signed minimal allowed-purchase receipt, separate denial
   proof, and simulated fallback capability.

The other three API adapters belong in the live website menu and roadmap. They enter the final video only if their acceptance gates are fully green.
