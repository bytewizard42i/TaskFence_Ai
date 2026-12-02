# Potential Masumi Integration

**Status:** Ideation only  
**Implementation status:** Not started  
**Last reviewed:** July 20, 2026 (ledger-9-era annotations added December 1, 2026 — see "Ledger 9 era update" below)  
**Working feature name:** Fenced Agent Commerce

Current TaskFence implementation status is centralized in the
[documentation index](README.md).

This document records a potential integration between TaskFence Ai and the
Masumi ecosystem. It is not an approved build specification, dependency
decision, deployment plan, or claim that the two protocols are currently
connected.

## Ledger 9 era update (December 2026)

This section annotates the July 2026 ideation record against the Midnight
ledger 9 era. Facts below are drawn from the ground-truth fact sheet at
`DIDzMonolith-docs/LEDGER9_FACT_SHEET_2026-12-01.md` (compiled 2026-12-01);
bracketed citations (`S1`–`S7`) refer to that sheet's source list. Adding this
section does not change the document's status: still ideation only, not an
approved build specification, and nothing described here is implemented.

What changes for this integration design:

1. **Midnight mainnet is live on ledger 9.1.0.1** — upgraded in-place on
   November 6, 2026 [S2, S3]. When this document was written, any Midnight-side
   verification or receipt contract was a "someday" assumption. The rail now
   exists: future design work can target a live network rather than a
   hypothetical one.
2. **The cNIGHT → mNIGHT bridge ships inside ledger 9 but is OFF pending a
   separate governance action** [S2, S3, S7]. Midnight↔Cardano value transfer
   is designed but not yet active. Direct consequence: Masumi's Cardano escrow
   remains the only live cross-chain payment rail for agent commerce. Any
   design element that assumes bridged NIGHT or x402-style payment bridging on
   Midnight must be labeled **dependent on a future governance action**; no
   activation timeline is verified.
3. **Preview was relaunched as a brand-new chain on November 7, 2026** — all
   old contracts, balances, and history are gone [S2]. Any Midnight-side test
   wiring must target the new chain from scratch. Note: this concerns
   *Midnight* Preview; Masumi's own Cardano Preprod environment is a separate
   network and is unaffected by Midnight's relaunch.
4. **Contract-to-contract calls and events now exist, but are UNSHIELDED-only
   in this first phase** [S2, S3]. A future Masumi-facing verification contract
   on Midnight (for example, one that checks receipt evidence) could be
   composed from multiple contracts and emit indexer-observable events — but
   only for unshielded data. Shielded cross-contract composition is NOT
   available; do not design around it.
5. **Cross-chain receipt verification is now natively possible in-circuit**:
   ledger-9-era Compact (toolchain 0.36.x, language 0.28) adds ed25519 /
   Curve25519 verification, ECDSA over secp256k1 and secp256r1, plus `keccak256`
   and `sha512` [S2, S3, S4, S5]. ed25519 is Cardano's signature scheme, so
   Masumi/Cardano-signed receipts could in principle be verified inside a
   Midnight circuit rather than only off-chain. (The primitives are documented;
   using them for receipt verification remains our inference, not a shipped
   capability.)
6. **Verifier-key churn on recompile matters for any long-lived on-chain
   component**: contracts compiled before the upgrade keep working with ZK
   artifact verification mode `require-if-present`, but recompiling anything
   under toolchain 0.36.x changes its verifier keys even if the source is
   unchanged (ZKIR v2 → v3) [S2, S3, S5-0.36]. A contract deployed without a
   **maintenance authority** can never be migrated — it must be redeployed.
   Any future on-chain registry mirror or receipt verifier for this integration
   should carry a maintenance authority from day one.
7. **Toolchain floor**: anything built now requires compactc 0.36.1 (language
   0.28), Midnight.js 5.0.1, and Wallet SDK 2.0.1 — nothing from the 0.31.x /
   Midnight.js 4.x / Wallet SDK 1.x era can transact on any network anymore
   [S1].
8. **No contract-visible wall-clock or block-time primitive is confirmed in
   ledger 9** (marked UNVERIFIED in the fact sheet, §2.4). This matters for
   dispute-window deadlines and payment timing below: time-based enforcement
   must remain off-chain infrastructure. This happens to match the document's
   existing architecture, since TaskFence enforcement is off-chain by design.

## Research confidence and novelty boundary

This document is an integration-fit hypothesis, not a competitive or prior-art
audit of Masumi. The review covered selected public product documentation and
repositories at a feature-summary level. It did not exhaustively inspect every
Masumi source branch, issue, proposal, roadmap item, marketplace control,
organization permission, approval flow, budget mechanism, or unpublished
design.

TaskFence therefore does **not** currently claim that Masumi lacks approvals,
budgets, delegated-agent controls, portable authority envelopes, or any other
feature proposed below. “Bounded subcontracting” is a promising differentiation
hypothesis whose novelty remains unverified. Before partnership, investor, or
judge material makes a comparative claim, perform and record a dedicated
overlap audit against current Masumi code, documentation, proposals, issues,
and product behavior.

## Executive conclusion

Masumi appears to be a strong strategic fit for TaskFence when it is treated as
a downstream agent-discovery and payment rail rather than part of TaskFence's
trusted enforcement core.

Masumi can answer questions such as:

- Which agentic services are registered?
- What capabilities and prices do they advertise?
- How can a buyer place payment into escrow?
- What job and payment state exists on-chain?
- Which input and output hashes accompany a completed job?

TaskFence answers a different set of questions:

- Did the human authorize this exact task?
- May this agent contact this exact counterparty?
- How much may it spend, in which asset, and on which network?
- What information may leave the user's boundary?
- May the hired agent subcontract work to another agent?
- What should happen if the identity, quote, scope, or timing changes?
- Which proposed provider calls were denied before execution?

The clearest combined position is:

> Masumi makes agent-to-agent commerce possible. TaskFence makes that commerce
> human-authorized and bounded.

## Responsibility boundary

| Responsibility | TaskFence Ai | Masumi |
| --- | --- | --- |
| Capture human intent and boundaries | Primary | Not proposed |
| Deterministically allow or deny an action | Primary | Not proposed |
| Hold provider credentials away from the model | Primary | Payment node also protects its own secrets |
| Discover registered agentic services | Consume through an adapter | Primary registry function |
| Provide stable agent identifiers and advertised metadata | Verify and constrain | Primary registry function |
| Lock payment in escrow | Authorize before invocation | Primary payment function |
| Track on-chain payment state | Interpret and reconcile | Primary payment function |
| Verify permitted output disclosure | Primary | Not proposed |
| Record job input and output hashes | Cross-reference in receipt | Decision logging function |
| Prove denied provider calls | Primary | Not proposed |

TaskFence must remain able to deny a Masumi action even if the model, selected
agent, marketplace, registry response, or payment quote asks for more
authority. Masumi identity, registration, or reputation evidence may inform a
TaskFence policy, but it must never create authority by itself.

## Strongest initial use case

A user gives a local Ai agent an intent such as:

> Hire a registered research agent to produce a competitor report. Spend no
> more than 5 USDM, finish within 20 minutes, disclose only the company names I
> provide, and do not subcontract the work.

The potential flow is:

1. TaskFence activates a signed Fence containing the permitted capability,
   counterparty requirements, maximum amount, asset, network, expiration,
   disclosure policy, and delegation depth.
2. The local agent requests read-only registry discovery.
3. A Masumi adapter retrieves candidate agents and normalizes their advertised
   identities, capabilities, endpoints, and pricing.
4. TaskFence rejects candidates that do not satisfy the Fence.
5. The adapter requests a job quotation or starts only the explicitly permitted
   pre-payment phase.
6. TaskFence evaluates the final agent identifier, quote, deadlines, requested
   input, and payment details.
7. TaskFence atomically reserves the permitted budget and action count.
8. Only the trusted adapter may ask the Masumi Payment Service to place funds
   into escrow.
9. TaskFence monitors the job and payment states without giving the model direct
   wallet or payment credentials.
10. The output disclosure gate checks the returned result before releasing it
    to the local agent or user interface.
11. A signed TaskFence receipt cross-references the Masumi job and payment
    evidence without placing private inputs or outputs on-chain.

```mermaid
flowchart TD
    Human["Human intent and limits"] --> Fence["TaskFence Authority Card"]
    Fence --> Discovery["Masumi registry discovery"]
    Discovery --> CandidateCheck["TaskFence identity and capability check"]
    CandidateCheck --> Quote["Quote or start-job preflight"]
    Quote --> FinalCheck["TaskFence price, time, scope, and disclosure check"]
    FinalCheck -->|Allowed| Reserve["Atomic TaskFence reservation"]
    FinalCheck -->|Denied| Denial["Signed denial evidence, no payment call"]
    Reserve --> Escrow["Masumi escrow purchase"]
    Escrow --> Work["Registered agent performs work"]
    Work --> OutputGate["TaskFence output disclosure gate"]
    OutputGate --> Receipt["Cross-protocol signed receipt"]
```

## Proposed Authority Envelope

A future Masumi-specific Fence profile could constrain:

- Allowed capability name and version
- Exact permitted `agentIdentifier` values or approved identity criteria
- Exact seller verification key when required
- Permitted registry and service endpoints
- Preprod or Mainnet network (note added December 2026: these are Masumi's
  Cardano environment names. Midnight also has networks named Preview, Preprod,
  and Mainnet; a combined deployment must keep the two ecosystems' network
  identifiers unambiguous in configuration and receipts)
- Permitted payment asset
- Maximum price per job
- Maximum cumulative escrow commitment
- Fixed, tiered, or dynamic pricing permission
- Maximum number of jobs
- Earliest and latest permitted payment time
- Maximum job duration
- Required dispute-review window
- Permitted input fields and data classifications
- Permitted output fields and data classifications
- Maximum subcontracting depth
- Maximum child-Fence budget
- Human approval requirement for identity or quote changes
- Refund conditions and escalation policy

Dynamic pricing requires a two-phase decision. Permission to obtain a quote
must not become permission to pay it. The quoted price, identity, and deadlines
must be frozen into a new deterministic evaluation before escrow is requested.

## Masumi lifecycle mapping

Masumi documents an asynchronous escrow lifecycle that includes
`FundsLockingRequested`, `FundsLocked`, `ResultSubmitted`, `Completed`, and
refund or dispute states. A future adapter must map those states carefully
without pretending that an on-chain action can be undone instantly.

| Masumi condition | Proposed TaskFence treatment |
| --- | --- |
| Registry discovery | Read-only observation, no authority consumed |
| Quote or `/start_job` preflight | Provider contact and disclosure event, explicitly constrained |
| Purchase proposed | Deterministic evaluation before any payment call |
| `FundsLockingRequested` | Reservation remains pending and cannot be reused |
| `FundsLocked` | Budget becomes committed to escrow |
| Uncertain submission result | Preserve an uncertain reservation until reconciled |
| `ResultSubmitted` | Verify result hash and permitted output during the dispute window |
| `Completed` | Settle the TaskFence action and produce final proof |
| Refund requested | Record a compensating lifecycle event, do not erase history |
| Refund authorized or withdrawn | Reconcile returned value while preserving the original commitment record |
| Disputed | Halt further delegated actions and require explicit operator review |

Revoking a Fence after funds are locked cannot erase the escrow transaction.
Revocation can stop additional actions, prevent further disclosures, and invoke
an authorized refund path when one remains available. The interface and receipt
must state this limitation plainly.

## Bounded subcontracting

The most differentiated long-term integration may be safe subcontracting among
Masumi agents.

This is future architecture. TaskFence currently implements and tests only a
direct-child attenuation comparison. It does not yet issue production child
Fences, maintain an arbitrary-depth lineage store, or perform cascade
revocation. A Masumi integration cannot rely on those capabilities until they
are implemented and tested end to end.

If Agent A has authority to hire Agent B, TaskFence could issue Agent B an
attenuated child Fence. Every child must be strictly narrower than its parent.
Potential rules include:

- The child's cumulative budget must be smaller than the parent's remaining
  budget.
- The child's scope must be a strict subset of the parent's scope.
- The child's expiration must be earlier than the parent's expiration.
- The child may receive only the minimum approved input fields.
- The child may contact only explicitly permitted agent identifiers.
- A configured delegation-depth limit must prevent uncontrolled recursion.
- No child may amend or widen its parent Fence.
- The parent remains accountable for the authority it consumed and delegated.

Example:

> John authorizes Agent A to spend up to 20 USDM. Agent A may create one child
> Fence allowing Agent B to spend up to 5 USDM on a narrower research task.
> Agent B may not delegate again.

This produces a provable chain of diminishing authority across an agentic
supply chain.

## Identity interpretation

Masumi's documentation describes a registered agentic service as having an
on-chain NFT identity containing metadata such as its name, endpoint,
capability, pricing, and author information. Registration is permissionless.

TaskFence should therefore interpret Masumi identity as:

- A stable registry identifier
- Counterparty and endpoint provenance
- Advertised capability and pricing evidence
- A useful input to allowlists or human approval

TaskFence should not interpret registration alone as:

- Proof of service quality
- Proof of legal identity or KYC
- Proof that the service is safe
- Permission to spend money
- Permission to disclose user data
- Permission to substitute that agent for an authorized counterparty

AgenticDID could later supply a separate human or organizational identity
adapter. It is not required for a standalone TaskFence-to-Masumi integration.

## Provider adapter recommendation

The strongest architectural option is a dedicated TaskFence Masumi provider
adapter using the Registry Service, Agentic Service, and Payment Service APIs.

The local model should receive narrow proposal tools such as:

- Discover agents matching an authorized capability
- Propose one registered agent
- Request a bounded quote
- Propose a Masumi purchase
- Check an existing job's status
- Propose a refund request

The model should never receive:

- An unrestricted payment tool
- Masumi API keys
- Wallet signing material
- Purchasing-wallet secrets
- An arbitrary registry endpoint
- An arbitrary agent endpoint
- Permission to modify payment fields after evaluation

The trusted TaskFence adapter would validate and normalize all Masumi data,
evaluate the proposed effect, hold the credentials, perform the provider call,
and return reduced evidence.

## MCP integration position

Masumi maintains an MCP server that can discover agents, retrieve input
schemas, hire agents, and monitor jobs. This may be useful for prototyping and
read-only discovery.

The raw MCP purchasing tool should not become TaskFence's enforcement boundary.
If an MCP tool can initiate payment, it must be wrapped beneath TaskFence so the
deterministic gateway can deny the call before the tool reaches Masumi.

A reasonable division would be:

- MCP for registry discovery and normalized status queries
- TaskFence for authority evaluation, reservation, credentials, payment
  invocation, reconciliation, and signed evidence

The direct REST APIs remain the preferred candidate for the first trustworthy
provider adapter because their inputs and effects can be mapped explicitly to
TaskFence schemas.

## Cross-protocol receipt

This section describes a future receipt profile. The current TaskFence shopping
flow signs one minimal allowed-action receipt with a process-local Ed25519 key;
its controlled denial proof is separate. A Masumi adapter would need a durable
signer and an explicitly versioned cross-protocol evidence schema before making
the broader claims below.

A future reduced receipt could include:

- TaskFence Fence identifier and version
- TaskFence decision-receipt hash and signature
- Masumi network
- Masumi `agentIdentifier`
- Masumi `blockchainIdentifier`
- Purchaser nonce or a safe reference to it
- Authorized maximum amount
- Actual amount committed to escrow
- Payment asset
- Canonical input hash
- Result hash
- Final observed purchase state
- Relevant transaction identifier when safely available
- Denied provider-call count
- Human-readable policy decision
- Output-disclosure decision

Masumi's decision logging records hashes rather than raw job inputs and outputs.
TaskFence could cross-reference those hashes while retaining the private source
material locally. The hash must be computed from the same canonical byte
representation expected by the Masumi workflow, and the canonicalization
version must be recorded so later verification is reproducible.

The combined evidence would make two distinct claims:

1. Masumi evidence identifies the registered service, escrow lifecycle, and
   job input or output commitments.
2. TaskFence evidence explains why the action was authorized, which limits
   applied, what data was permitted, and which proposed provider calls were
   denied before execution.

*(December 2026 ledger 9 note: the receipt profile above is strengthened by
new Midnight primitives. ed25519 — Cardano's signature scheme — is now
verifiable natively inside Compact circuits (toolchain 0.36.x), along with
`keccak256`/`sha512`, so Masumi-signed evidence could be checked in-circuit on
Midnight rather than only off-chain. Caveat: contract-to-contract calls and
events in ledger 9's first phase are unshielded-only, so any on-chain receipt
verification exposes whatever it checks. The off-chain signed-receipt design
above therefore remains the correct starting point; any on-chain component is a
later, deliberate disclosure trade-off.)*

## Potential product surface

Possible names include:

- TaskFence Masumi Adapter
- Fenced Agent Commerce
- Authority-Bound Agent Commerce
- TaskFence for Masumi

Potential ecosystem features include:

- A `TaskFence Protected` integration badge with a precisely defined meaning
- Fence-aware Masumi agent listings
- A reusable Authority Envelope schema for agent purchases
- Child-Fence support for agent subcontracting
- A Masumi payment adapter in the TaskFence provider SDK
- A receipt verifier that checks both TaskFence signatures and Masumi hashes
- A future Masumi Improvement Proposal describing portable authority envelopes

Any badge must describe a verifiable integration property. It must not imply
that TaskFence endorses the quality, legality, or security of a registered
agent.

## Hackathon position

Masumi should not replace the current OpenAI plus Stripe sandbox demonstration
inside the critical hackathon path.

Reasons:

- Masumi documents an estimated 30 to 120 seconds for on-chain escrow
  confirmation, which is poorly matched to a flawless 60-second demonstration.
- A Masumi Node introduces wallets, Cardano transaction fees, stablecoin
  balances, database operations, blockchain-provider configuration, and
  additional monitoring.
- Preprod availability and blockchain timing introduce external uncertainty.
- TaskFence must first prove its own deterministic authority boundary clearly.

A prudent progression would be:

1. Keep the OpenAI plus Stripe sandbox path as the polished primary demo.
2. Present Masumi as a planned agent-to-agent commerce adapter.
3. If appropriate later, validate read-only registry discovery in isolation.
4. Build and test a Preprod adapter after the core hackathon experience is
   stable.
5. Demonstrate one successful bounded escrow and one denied unauthorized agent
   purchase.
6. Add child-Fence subcontracting only after single-agent purchasing and
   reconciliation are proven.

## Risks and unresolved questions

Before approving implementation, the project should answer:

- Will TaskFence operate its own Masumi Node or use hosted Masumi
  infrastructure?
- Which pricing modes will the first adapter support?
- Which asset and network will be permitted?
- What exact Masumi response constitutes an irrevocable or committed spend?
- How will TaskFence reconcile timeouts when the chain state is temporarily
  unknown?
- How will exact input and result canonicalization be reproduced?
- Which registry properties may satisfy a counterparty policy?
- How will endpoint changes or reminted agent identities affect allowlists?
- What refund conditions can TaskFence invoke automatically, if any?
- What requires new human approval?
- How will dispute-window deadlines be monitored durably across restarts?
- Which metadata is safe to include in receipts and public demonstrations?
- How will transaction fees and minimum viable job prices affect buyers and
  sellers?
- Is MCP used only for discovery, or wrapped beneath the trusted adapter?
- What security review is required before wallet credentials are introduced?
- Should a future integration target Masumi Payment Service directly, Sokosumi,
  x402 Cardano, or a deliberately narrow combination?

### Open questions refreshed (December 2026, ledger 9 era)

Several questions above are answered or sharpened by ledger-9 facts (per
`DIDzMonolith-docs/LEDGER9_FACT_SHEET_2026-12-01.md`):

- **The x402 / payment-rail question is partially answered.** The cNIGHT →
  mNIGHT bridge ships in ledger 9 but is OFF pending a separate governance
  action, with no verified activation timeline. Midnight↔Cardano value transfer
  is designed but not live. Until that governance action lands, Masumi's
  Cardano escrow is the only live cross-chain payment option, so the payment
  rail for this integration stays Cardano-side regardless of any future
  Midnight components. Any x402-on-Midnight idea must be labeled dependent on
  that future governance action.
- **Receipt verification is sharpened.** ed25519 verification is native in
  ledger-9-era Compact, so the proposed "receipt verifier that checks both
  TaskFence signatures and Masumi hashes" could gain an on-chain component.
  New open question: should it? First-phase cross-contract calls and events are
  unshielded-only, so on-chain verification discloses whatever it checks —
  this is a deliberate privacy trade-off, not a free upgrade.
- **Deadline monitoring remains open and is sharpened.** No contract-visible
  wall-clock/block-time primitive is confirmed in ledger 9, so dispute-window
  deadline monitoring must remain off-chain infrastructure even if receipt or
  registry components later move on-chain. This reinforces rather than changes
  the existing question.
- **New open question: maintenance authority.** If any long-lived Midnight
  contract is ever deployed for this integration (registry mirror, receipt
  verifier), recompiling under toolchain 0.36.x changes its verifier keys
  (ZKIR v3), and a contract deployed without a maintenance authority can never
  be migrated — only redeployed. The maintenance-authority decision must be
  made at first deployment, not retrofitted.
- **New open question: network targeting for tests.** Midnight Preview was
  relaunched as a brand-new chain on November 7, 2026 (nothing survived).
  Any future Midnight-side test wiring targets the new Preview chain from
  scratch; Masumi's Cardano Preprod environment is unaffected and remains the
  correct payment-side test target.

## Decision criteria

The integration should proceed only if a prototype can prove all of the
following:

- A model cannot invoke an unrestricted purchase tool.
- Secrets never enter model context, browser code, logs, or receipts.
- A quote above the Fence is denied before `/purchase`.
- A substituted agent identifier is denied before provider execution.
- An unapproved input field is stopped before `/start_job` or equivalent
  disclosure.
- Duplicate requests cannot create duplicate escrow commitments.
- Uncertain provider outcomes remain reserved until reconciled.
- Revocation semantics remain truthful after escrow is locked.
- Result hashes and output disclosure are verified independently.
- A complete receipt can be reconstructed without exposing private job data.
- Preprod testing does not share credentials, wallets, databases, or state with
  Mainnet.

## Current official references

- [Masumi Network](https://www.masumi.network/)
- [Masumi Developer Hub](https://www.masumi.network/dev)
- [Payments and Escrow](https://docs.masumi.network/core-concepts/payments)
- [Decision Logging](https://docs.masumi.network/core-concepts/decision-logging)
- [Agent Identity and NFT](https://docs.masumi.network/documentation/technical-documentation/agent-identity-nft)
- [Configure Agent Pricing](https://docs.masumi.network/documentation/how-to-guides/configure-agent-pricing)
- [Agent State Persistence and Recovery](https://docs.masumi.network/documentation/technical-documentation/agent-state-persistence)
- [Environments](https://docs.masumi.network/core-concepts/environments)
- [Masumi Payment Service](https://github.com/masumi-network/masumi-payment-service)
- [Masumi MCP Server](https://github.com/masumi-network/masumi-mcp-server)
- [Masumi Explorer](https://www.masumi.network/explorer)

These references are current as of the review date above. Their APIs,
deployment products, pricing, lifecycle behavior, and network requirements must
be verified again before any implementation decision.
