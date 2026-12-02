# TaskFence Ai: DIDzM Flow and Safeguards Integration

> Status: Active design record
>
> Prepared: 2026-07-18
>
> Purpose: Extract John's recurring flow and safeguards from HelixCTW, RWAz, DIDz, and DIDzM, then translate the strongest ideas into a standalone TaskFence Protocol.
>
> Original implementation state on July 18, 2026: Design only. This document
> preserves the adoption reasoning and does not, by itself, establish current
> implementation status.

## Ledger 9 era update (December 2026)

> Added 2026-12-01. Ground truth: `DIDzMonolith-docs/LEDGER9_FACT_SHEET_2026-12-01.md`.
> This section annotates the July 2026 design record for the Midnight ledger-9
> era. The original text below is preserved; inline dated notes appear only
> where the ledger transition changes a factual assumption.

**Network reality.** Midnight Mainnet is live on ledger 9.1.0.1 (in-place
upgrade from ledger 8 on 6 November 2026). Preview was relaunched as a
brand-new chain on 7 November 2026 — everything deployed on the old Preview
chain is gone. Preprod carried its state over in an in-place upgrade. The old
mid-2026 guidance to "stay on compactc 0.31.x for Mainnet" is obsolete: ledger
8 transactions do not decode on any public network anymore.

**Toolchain reality.** The DIDzM-side contracts this document references
(DIDz, AgenticDID, scoped-grant modules) were validated on compactc 0.31.1
(language 0.23.0). The current compiler is compactc 0.36.1 (language 0.28.0,
runtime 0.21.0). Consequences for any future compilation of scoped-grant style
modules:

- Recompilation with 0.36.1 is required for any contract that participates in
  cross-contract interactions — the 0.36.x security fix binds a cross-contract
  call's proof to the callee circuit named at the call site, so callers MUST be
  recompiled and old keys removed, not just supplemented.
- Recompiling ANY pre-upgrade contract changes its verifier keys even if the
  source is unchanged (ZKIR v2 → v3). Deployed contracts keep working only with
  their original artifacts/keys unless the contract's maintenance authority
  inserts the new keys.
- A contract deployed WITHOUT a maintenance authority can never be migrated —
  it can only be redeployed. Any future on-chain grant/receipt contract must
  therefore be designed with a maintenance authority from day one.
- Contracts compiled with 0.31.1 keep working post-upgrade (with
  `verify: 'require-if-present'` in the ZK config provider); contracts compiled
  with 0.30.0 are refused outright by Midnight.js 5. New deployments must use
  0.36.1 artifacts.

**New capabilities relevant to the grant/receipt model:**

- **Contract-to-contract calls** (first phase: unshielded data only) and
  **event emission** (first phase: unshielded events only, indexer ≥ 4.4.101).
  Cascade revocation across contracts is now composable on-chain — a parent
  grant contract can call a child grant contract's revoke operation in one
  transaction — but only in the unshielded domain for now. Shielded
  cross-contract composition is still NOT available.
- **Native signature verification in Compact circuits**: `ed25519Verify` /
  `Ed25519Signature` (toolchain 0.35.0), plus Jubjub-Schnorr verification
  (0.34.0). TaskFence-style Ed25519 receipts (§6.3) can now be verified
  natively inside Midnight circuits — this was NOT possible in the ledger-8
  era and removes the largest cryptographic impedance mismatch between the
  TaskFence receipt format and a future on-chain proof provider.
- **Native `keccak256` and `sha512`**, plus secp256k1/secp256r1 ECDSA
  verification — receipt hash chains and cross-chain signed artifacts are now
  cheap to verify in-circuit.
- **`kernel.caller()`** (0.35.0): a circuit can read its caller as a contract
  or user address — directly relevant to caller-authenticated revocation and
  grant-presentation patterns. Caveat: top-level user calls fail on-chain in
  some configurations; read the 0.35.0 release notes before designing with it.

**What ledger 9 does NOT provide:**

- No contract-visible timestamp/block-time primitive is confirmed — the fact
  sheet marks this **UNVERIFIED**. This matters directly: Fence expiry
  semantics (§4.2, §5.3) assume time-bounded authority. If expiry is ever
  enforced on-chain, it cannot rely on reading chain time inside a contract
  until this is verified; expiry-by-chain-time remains an open verification
  item (see below).
- No delegation or covenant primitive appears in any ledger-9 release note.
  Attenuation-only delegation (§5.4) remains an application-level design rule,
  not a ledger feature.
- The cNIGHT → mNIGHT bridge ships inside ledger 9 but is NOT turned on — any
  pathway depending on bridged NIGHT is dependent on a future governance
  action.

**Client stack for any future receipt-audit listener or on-chain adapter:**
Midnight.js 5.0.1 and Wallet SDK 2.0.1 are required (Wallet SDK 1.x cannot
transact on any network anymore; Midnight.js 5 is ESM-only, Node 22.12+).
Breaking change relevant to receipt auditing: indexer/contract-action
subscriptions without an explicit offset deliver only NEW actions — pass
offset `0` to replay history. A receipt-audit listener built naively on the
default subscription behavior would silently miss all historical receipts.

**Effect on the P3 "optional future proof and authority providers" path (§9):**

- *Easier:* native Ed25519 verification means TaskFence receipts can be
  consumed by Midnight contracts without wrapping them in a foreign signature
  scheme; cross-contract calls make AgenticDID-style grant presentation and
  cascade revocation composable (unshielded); events give the indexer a
  native revocation/audit signal; `kernel.caller()` enables
  caller-authenticated grant verification; Mainnet being live means the path
  no longer depends on testnet-only infrastructure.
- *Harder / unchanged:* the DIDzM-side contracts must be recompiled to 0.36.1
  to participate in any cross-contract interaction, with verifier-key rotation
  as a hard prerequisite (and redeployment as the only option where no
  maintenance authority exists); shielded cross-contract composition — the
  privacy-preserving version of the grant cascade — is still unavailable; and
  no on-chain timestamp primitive is confirmed, so on-chain expiry enforcement
  cannot be assumed.

### Open verification items (as of 2026-12-01)

Flagged UNVERIFIED in the fact sheet and material to this design:

1. **Contract-visible timestamps** — unconfirmed. Fence expiry-by-chain-time
   is an assumption of this design, not a verified ledger capability. Verify
   before committing any on-chain expiry enforcement.
2. **Delegation primitives** — no shielded or native delegation primitive is
   documented. Attenuation/cascade semantics must continue to be enforced in
   application logic (as they are today).
3. **Multi-party transaction merging / intent composition** — no changes
   documented; do not assume atomic multi-party grant+action composition
   on-chain.

Current implementation status is centralized in the
[documentation index](README.md). Since this design record was written,
TaskFence has implemented the deterministic evaluator, atomic SQLite
reservations, lifecycle controls, output gating, direct-child attenuation
comparison, OpenAI proposal-only agent, Stripe sandbox shopping adapter,
minimal Ed25519 receipt, and public safety boundary. Important limits remain:

- only Buy an Item uses the public RealDeal OpenAI-plus-Stripe path; the other
  three tasks are scripted provider previews;
- the observer presents returned events after the broker completes the run;
- the signed receipt covers the allowed purchase, while denial proof is
  separate;
- the default signing key is process-local;
- direct-child attenuation is tested, but child issuance, arbitrary-depth
  lineage, and cascade revocation are not implemented;
- the experimental MCP server has only a fixed-time preview tool and an
  evaluation-only decision tool.

## 1. Method and evidence boundary

This review used the canonical native WSL repositories and treated them as read-only sources. No source project was modified.

| Source | Reviewed commit | Primary documents used |
| --- | --- | --- |
| HelixCTW | 5406a11dd8b4c9b50d833e973f3391c9665032ee | README.md, docs/ARCHITECTURE.md, docs/AUTHORITY_TIERS_DATA_ACCESS.md, docs/PRIVATEEYE_OPSEC_INTEGRATION.md, README-Alice-5-6SOL-HelixCTW_DIDzM_Success_Plan.md |
| RWAz | c61b2aca03dcc806be44da435861060003a73790 | README.md, docs/ARCHITECTURE.md, docs/AUTHORITY_TIERS_DATA_ACCESS.md, docs/DIDZ_CONSTITUTION.md, docs/PRUNING_AND_ARCHIVAL_DESIGN.md |
| DIDz | 6b447445cbb981b13be17b65c96171ef02f39f0f | README.md, docs/DIDZ_CONSTITUTION.md, docs/DIDZ_DID_FOUNDATION_ARCHITECTURE.md, docs/TRUSTED_ISSUER_AGENT_ARCHITECTURE.md, docs/SHARED_AgenticDID_SPECS.md, docs/dynamic-intent-scoped-permissions.md |
| DIDzM | 98f4bfc2cb64797616173c8b77a2def6074f4bb3 | DIDzMonolith-docs/DIVISION_OF_LABOR_and_Architecture_Scaffold.md |

The documents contain a mixture of implemented behavior, draft constitutions, design specifications, older demonstrations, and future proposals. TaskFence therefore uses these evidence labels:

- SOURCE INVARIANT: a recurring design rule found across John's documents.
- ADOPTED: part of the TaskFence design baseline.
- BUILD TARGET: required behavior that still needs implementation and tests.
- DEFERRED: useful after the hackathon spine works.
- NOT ADOPTED: deliberately excluded from the standalone iteration.

## 2. John's recurring design grammar

Across all four systems, the same architecture appears in different forms.

| Recurring idea | Meaning in John's source systems | TaskFence translation |
| --- | --- | --- |
| Identity is not authority | DIDz says who exists; credentials prove claims; grants give temporary power | An agent ID never authorizes an action. Only an active Fence does |
| Intent becomes a grant | Natural language is compiled into scope, amount, expiry, and counterparty | A reviewed task becomes a deterministic Fence before any tool runs |
| One gateway enforces | HelixCTW authorizes, verifies, gates, serves, and settles | Real provider credentials and implementations exist only behind the broker |
| Prove the minimum | Verifiers learn a narrow fact, often one boolean result | Providers receive minimized inputs and agents receive Fence-scoped outputs |
| Stable identity, changing entitlement | RWAz keeps object identity stable while title and status change | Tool and resource IDs stay stable while Fences activate, suspend, expire, and revoke |
| Authority only narrows | Child grants are strict subsets of their parents | Child Fences cannot broaden any controlled dimension |
| Revocation follows lineage | Parent revocation invalidates descendants | Children, sessions, approvals, and dependent reservations become unusable |
| Replay is a separate threat | Proofs bind to a context and one-time nullifier | Every action binds to an idempotency key and one-time context nonce |
| Hot state is not truth | HelixCTW caches are reconstructible from authoritative sources | Dashboards and projections rebuild from Fence transitions and signed receipts |
| Audit must not become surveillance | Audit memory stores hashes and outcomes, not full prompts | Receipts omit secrets, raw prompts, credentials, and unrestricted results |
| Build the first real slice | Contract, one real circuit, end-to-end test, then UI | Evaluator, atomic ledger, provider spy, negative tests, then the polished demo |
| Truth labeling matters | Real, mock, stub, planned, and experimental paths remain distinct | Every feature and demo mode carries an evidence label |

The concise TaskFence version is:

> Give an identified agent a temporary work order, not a master key.

## 3. The flows John already designed

### 3.1 DIDz trust flow

The DIDz trust triangle separates three roles:

1. An issuer is trusted only for defined credential types, entity types, jurisdictions, and validity periods.
2. A holder controls the credential or private fact.
3. A verifier asks for the minimum claim it needs.
4. The holder presents a narrow proof.
5. The verifier learns the result and required provenance, not the complete private record.

TaskFence adopts the separation, but does not require credentials for the hackathon demo. A future credential provider can answer a narrow question such as, "Is this agent operated by an approved organization?" That answer can become one policy input. It does not replace the Fence.

### 3.2 AgenticDID intent-to-authority flow

John's dynamic intent model is almost the TaskFence product in protocol form:

1. The user expresses intent.
2. A local component interprets the intent.
3. The component proposes a scoped grant.
4. The user reviews or activates it.
5. The agent presents authority for a proposed action.
6. The counterparty verifies that the action fits.
7. The operation is approved or rejected.

The important safeguard is that the model does not receive broad credentials and promise to behave. Authority is narrowed before execution.

> Ledger 9 note (2026-12-01): if this flow is ever instantiated on-chain, the scoped-grant contracts involved must be recompiled with compactc 0.36.1 and their verifier keys rotated (ZKIR v3) before they can participate in cross-contract interactions — see the Ledger 9 era update at the top of this document.

### 3.3 RWAz stable-object flow

RWAz separates permanent object identity from mutable ownership and status:

1. Resolve the stable object.
2. Verify the caller's current entitlement.
3. Verify blocking conditions such as an encumbrance.
4. Perform the allowed transition.
5. Append provenance without rewriting history.

TaskFence adopts this as stable resource identity. A repository, payment account, merchant, file tree, or API endpoint has its own resource reference. The Fence grants a temporary operation over that resource. Authority changes without redefining the resource.

### 3.4 HelixCTW gateway flow

HelixCTW's gateway is the clearest execution template:

~~~text
AUTHORIZE -> LOCATE -> FETCH -> VERIFY -> GATE -> SERVE -> SETTLE
~~~

TaskFence adapts that data flow into an action flow:

~~~text
INTENT -> ACTIVATE -> AUTHORIZE -> NORMALIZE -> RESERVE
       -> EXECUTE -> VERIFY -> GATE OUTPUT -> RECEIPT -> SETTLE
~~~

The original HelixCTW lesson that matters most is that storing a grant is not enforcement. Every operation must cross the gate.

### 3.5 DIDzM first-slice flow

DIDzM's architecture scaffold repeatedly recommends the same build discipline:

1. Define what John owns: use case, trust model, disclosure boundary, and user judgment.
2. Define what the application must build.
3. Inherit mature infrastructure instead of rebuilding it.
4. Build the smallest real vertical slice.
5. Prove it end to end in an automated test.
6. Add the user interface after the primitive works.

TaskFence follows this directly. The first slice is not a dashboard. It is one active Fence that permits an allowed action, blocks an overreach before provider execution, accounts atomically, produces a signed receipt, and revokes immediately.

## 4. The integrated TaskFence action lifecycle

~~~mermaid
flowchart LR
    H["Human intent"] --> C["Compile candidate Fence"]
    C --> R["Human review and activation"]
    R --> A["Authorize actor, Fence, lineage, and status"]
    A --> N["Normalize action envelope"]
    N --> Q["Reserve cumulative capacity atomically"]
    Q --> X["Execute minimized provider call"]
    X --> V["Verify provider outcome"]
    V --> G["Gate and redact output"]
    G --> E["Append signed receipt"]
    E --> S["Settle or release reservation"]

    A -->|deny| D["Structured denial"]
    Q -->|deny| D
    V -->|mismatch| D
    G -->|cannot sanitize| D
    D --> E
~~~

### 4.1 Intent

The compiler may use an Ai model to understand language, but its output is only a candidate Fence. Deterministic schema validation and human review establish the active policy.

### 4.2 Activate

Activation binds:

- principal and agent references
- intent hash and purpose
- allowed tools and operations
- stable resource references
- allowed counterparties and providers
- per-action and cumulative limits
- time window and expiry (Ledger 9 note, 2026-12-01: expiry enforcement off-chain is unaffected, but no contract-visible timestamp primitive is confirmed in ledger 9 — expiry-by-chain-time is an open verification item; see the Ledger 9 era update)
- maximum action count
- delegation policy
- approval policy
- output disclosure policy
- policy version and critical constraints

### 4.3 Authorize

Authorization resolves the current state on every action. It checks the Fence, parent lineage, suspension, revocation, expiry, exhaustion, agent binding, purpose, tool, resource, counterparty, provider, and constraint support.

### 4.4 Normalize

The broker converts framework-specific tool arguments into one canonical Action Envelope. Policy is evaluated against normalized values, never ambiguous model prose.

### 4.5 Reserve

Money, tokens, API calls, elapsed time, bytes, and action count are all meters. Cumulative capacity is reserved atomically before the provider call so concurrent actions cannot spend the same remaining authority.

### 4.6 Execute

The provider receives only the approved action. The agent never receives raw provider credentials, an unrestricted provider client, a general SQL tool, or a side channel around the broker.

### 4.7 Verify and gate output

Authorization of a request does not authorize every possible response. TaskFence checks provider identity, status, amount, resource, and output shape, then applies the Fence's disclosure policy. Forbidden fields are removed or the result is denied.

### 4.8 Receipt and settle

Every allow, deny, approval, provider failure, output denial, revocation, and lifecycle transition produces evidence. Successful work settles actual usage. Failed work releases or reconciles the reservation under an explicit provider rule.

## 5. Safeguards adopted into TaskFence

### 5.1 Two logical machines

ADOPTED:

- Identity machine: who the principal and agent are, key references, and trust status.
- Permission machine: the active Fence and its temporary authority.

An identity may remain in history while its authority is suspended or revoked.

### 5.2 Least-authority compilation

BUILD TARGET:

- Default deny.
- Exact operation and tool membership.
- Explicit resources and counterparties.
- Shortest practical expiry.
- Per-action and cumulative meters.
- No delegation unless selected.
- Minimal output disclosure.
- Plain-language human review before activation.

Ambiguous intent does not produce broad authority. The compiler must ask for review or generate a narrower candidate.

### 5.3 Explicit lifecycle

The Fence lifecycle is:

~~~text
draft -> active <-> suspended
active -> revoked
active -> expired
active -> exhausted
suspended -> revoked
suspended -> expired
~~~

- Suspended is reversible.
- Revoked, expired, and exhausted are terminal for that Fence version.
- Reactivation after a terminal state creates a new version and identity.
- History is appended, never erased.

### 5.4 Attenuation and cascade revocation design target

A child Fence must be a strict subset of its parent for:

- operation and tool scopes
- resources and counterparties
- provider list
- per-action and cumulative capacity
- remaining action count
- start and expiry window
- disclosure fields and maximum detail
- delegation depth
- approval exemptions
- custom critical constraints

Unknown comparison semantics fail closed. Parent capacity allocated to a child must be reserved or otherwise made impossible to double spend. Revoking a parent invalidates all descendants and dependent sessions.

> Ledger 9 note (2026-12-01): on-chain, this cascade is now composable — ledger 9 contract-to-contract calls let a parent grant contract invoke a child's revocation within one transaction. First phase is unshielded-only, so a privacy-preserving (shielded) cascade is still not available. No native delegation primitive exists in any ledger 9 release note; attenuation-only delegation remains an application-level rule either way.

For the hackathon, direct child delegation is optional. If it is shown, depth
one is the safe first slice. The schema and evaluator must not pretend that
arbitrary-depth cascade behavior exists before it is tested. The current code
implements the depth-one attenuation comparison only; it does not issue child
Fences or cascade revocation.

### 5.5 Counterparty and context binding

An action can be valid in one relationship and invalid in another. Each authorization may bind to:

- agent
- provider
- counterparty
- stable resource
- purpose
- task or session
- one-time nonce
- idempotency key
- expiry
- policy version

This blocks a valid approval from being reused with a different merchant, file, provider, or task.

### 5.6 Replay prevention

Idempotency and replay resistance solve related but different problems:

- The idempotency key makes a provider retry return the same logical result without executing twice.
- The context nonce is single-use and prevents a previously valid authorization from being replayed as a new request.
- The receipt binds both values to the normalized action hash.

### 5.7 Output authority and selective disclosure

HelixCTW's authority-tier idea becomes a per-tool Result Policy rather than one global clearance ladder.

The Result Policy can define:

- allowed output fields
- forbidden output fields
- maximum detail or classification
- maximum bytes or records
- secret and personal-data handling
- whether the result may enter working memory
- whether only a summary may be returned

The same provider query may therefore return different detail under different Fences. Output gating is part of the authoritative path, not a cosmetic filter after the agent has already seen the result.

### 5.8 Memory and logging minimization

TaskFence separates:

- Working memory: encrypted where practical, short-lived, task-bound, automatic expiry.
- Approved task summary: purpose-bound and explicitly retained.
- Audit memory: hashes, decision codes, counters, timestamps, proof references, and sanitized metadata.
- Forbidden memory: secrets, seed phrases, private keys, raw credentials, unnecessary personal data, and unrestricted provider results.

A classification step must run before persistence. Normal logs and receipts must never record raw prompts by default.

### 5.9 Reconstructible projections

The authoritative record is the ordered stream of:

- Fence creation and activation
- lifecycle transitions
- reservations and reconciliations
- approvals
- action receipts
- key rotations and signed checkpoints

Dashboard counters, timelines, and summaries are derived views. A reconstruction test must rebuild them from a disposable empty projection store.

### 5.10 Honest failure and truth labeling

Every user-visible capability carries one label:

- REAL: executed through the current authoritative broker and verified by tests.
- SIMULATED: deterministic provider behavior with no real external effect.
- STUB: interface exists but does not perform the behavior.
- PLANNED: accepted roadmap item with no runnable path.
- EXPERIMENTAL: runnable but not relied upon for the core claim.

Demo mode and a future cryptographic mode must be visually distinguishable.

## 6. Required protocol records

### 6.1 Fence

The v1 Fence must include at least:

| Field group | Required information |
| --- | --- |
| Identity | Fence ID, version, principal reference, agent reference, parent Fence |
| Intent | purpose, plain-language summary, intent hash |
| Scope | tools, operations, resources, providers, counterparties |
| Limits | per-action limits, cumulative meters, maximum actions, time window |
| Disclosure | allowed fields, forbidden fields, maximum detail, retention rule |
| Delegation | allowed flag, maximum depth, child allocation |
| Approval | actions that require a human, approval expiry, one-time use |
| Constraints | typed constraints, critical flag, evaluator version |
| Lifecycle | draft, active, suspended, revoked, expired, exhausted |
| Evidence | policy version, signing key reference, timestamps |

### 6.2 Action Envelope

The Action Envelope must include:

- request and idempotency identifiers
- one-time context nonce
- Fence ID and version
- agent, tool, operation, provider, resource, and counterparty
- purpose and session
- normalized arguments and input hash
- requested meter deltas
- expected result type and disclosure profile
- timestamp and expiry

### 6.3 Receipt

The fields below describe the broader protocol target. The current shopping
flow signs a smaller allowed-action receipt with a process-local key. Its
protection-plan denial, provider-call count, and
`deniedActionReachedProvider` value are separate evidence rather than fields in
that signed receipt.

The receipt must include:

- Fence and parent references
- normalized action hash
- decision and stable reason code
- policy and evaluator versions
- reservation, settlement, and release amounts
- lifecycle snapshot
- approval reference if present
- provider outcome classification
- sanitized output hash
- sequence number and previous receipt hash
- database timestamp
- signing key identifier and signature or signed checkpoint

Sensitive input and output values stay outside the receipt unless a narrow retention policy explicitly requires them.

> Ledger 9 note (2026-12-01): the choice of Ed25519 for receipt signing now pays off on-chain. Since toolchain 0.35.0, Compact contracts can natively verify Ed25519 signatures (`ed25519Verify`) — in the ledger-8 era this was impossible, so a Midnight proof provider would have required a foreign signature scheme or an off-chain verification step. A receipt-audit listener should also note the Midnight.js 5 / indexer breaking change: subscriptions without an explicit offset deliver only new actions; pass offset `0` to replay history.

## 7. Logical data separation

The hackathon may deploy one service, but its internal boundaries must be explicit.

| Plane | Stores | Must not store |
| --- | --- | --- |
| Authority | Fence state, lineage, status, policy version | provider secrets, raw private data |
| Metering | reservations, usage, reconciliation | prompts and provider result content |
| Execution | short-lived minimized request and provider response | long-lived unrestricted history |
| Secret custody | provider keys and signing keys | agent-readable values |
| Audit | hashes, decisions, reasons, counters, proof references | raw prompts, credentials, secret values |
| Presentation | sanitized result and human explanation | denied private fields |
| Public demo | synthetic task data and truth labels | live payment keys, arbitrary shell, private user data |

Longer term, these logical planes may become separate services or roles. For v1, least-privilege code paths and storage interfaces are sufficient.

## 8. Failure behavior

| Condition | Required behavior |
| --- | --- |
| Fence missing, stale, or malformed | Deny before provider execution |
| Parent lineage cannot be resolved | Deny |
| Critical constraint is unknown | Deny |
| Ledger is unavailable | Deny |
| Concurrent capacity conflict | One reservation wins, the other denies or retries safely |
| Duplicate idempotency key | Return the original logical outcome, never execute twice |
| Consumed context nonce | Deny replay |
| Human approval expires | Deny and require a new approval |
| Provider timeout | Keep a reconcilable state, then settle or release by provider rule |
| Provider result violates expectation | Do not serve it; reconcile and record failure |
| Output sanitizer fails | Deny or return a fixed minimal error |
| Receipt signing fails | Do not report verified success |
| Revocation races with execution | No new action starts; in-flight behavior follows an explicit safe rule |
| Projection store is lost | Rebuild from authoritative events and receipts |

## 9. Adoption priority

### P0: Hackathon proof

- Standalone deterministic Fence evaluator
- Identity and permission separation
- Active, suspended, revoked, expired, and exhausted states
- Exact scope, resource, counterparty, provider, time, action, and budget checks
- Atomic reservation and idempotency
- Context nonce replay prevention
- Provider spy proving denied actions never execute
- Output disclosure gate
- Signed hash-linked receipts
- Immediate revocation
- Safe simulated provider and prescribed OpenAI agent task
- Truth labels in the interface
- Negative, concurrency, privacy-log, resilience, and reconstruction tests

### P1: Submission polish if P0 is green

- One-time human approval
- Direct child Fence with attenuation tests
- Cascade revocation for the tested depth
- Stripe sandbox provider
- Pairwise task or session references
- Codex hook feedback around the authoritative broker
- Demo evidence export

### P2: Standalone product after submission

- Local MCP broker
- Docker package
- Real developer tool adapters
- Signing-key rotation and verification history
- Encrypted short-lived memory
- Policy templates and organization administration
- Cedar adapter evaluation
- Formal provider reconciliation

### P3: DIDzM integration

- AgenticDID proof-of-authority provider
- Midnight scoped-grant adapter
- DIDz trusted-issuer claim provider
- HelixCTW concierge and private-data gateway adapter
- RWAz resource and provenance adapter
- Privacy-preserving status and selective-disclosure proofs

> Ledger 9 note (2026-12-01): this path is now materially easier in some respects and constrained in others — Mainnet is live on ledger 9 (so it no longer depends on testnet-only infrastructure), Ed25519 receipts verify natively in-circuit, cross-contract calls and events enable composable unshielded grant/revocation flows, and `kernel.caller()` supports caller-authenticated verification. Constraints: the DIDzM-side contracts must first be recompiled with compactc 0.36.1 with verifier-key rotation (contracts lacking a maintenance authority can only be redeployed), shielded cross-contract composition is still unavailable (so the "privacy-preserving status and selective-disclosure proofs" item cannot yet use cross-contract composition), and no contract-visible timestamp primitive is confirmed — on-chain expiry enforcement cannot be assumed. Midnight.js 5.0.1 / Wallet SDK 2.0.1 are required for any client-side adapter. See the Ledger 9 era update at the top of this document.

## 10. Deliberately deferred or rejected

| Item | Decision | Reason |
| --- | --- | --- |
| Midnight on the public-demo critical path | DEFERRED | The standalone value and broker proof must work without chain availability. (Ledger 9 note, 2026-12-01: this decision is unchanged. The chain picture has improved — Mainnet is live since 6 Nov 2026 — but note that anything deployed on the old Preview chain was destroyed in the 7 Nov 2026 relaunch, so no prior testnet artifacts survive.) |
| HelixCTW runtime dependency | NOT ADOPTED for v1 | Keep a provider interface and avoid repo coupling |
| Filecoin, CockroachDB, TEE compute | NOT ADOPTED for v1 | They solve broader HelixCTW concerns, not the first TaskFence claim |
| Broad SQL or shell exposed to the public agent | REJECTED | Read-only does not prevent disclosure or overreach |
| Raw prompt audit logs | REJECTED | They create a surveillance store and secret-leak risk |
| Global private-data embeddings | REJECTED | Derived vectors can leak sensitive facts |
| Fraud burn or economic slashing | DEFERRED | Quarantine, suspension, and revocation are proportionate for v1 |
| Cover traffic as a privacy claim | REJECTED | It is not proof of unlinkability without a threat model and measurement |
| Arbitrary-depth delegation | DEFERRED | Ship only the depth that has complete attenuation and cascade tests |
| Heavy external policy engine | DEFERRED | A small deterministic evaluator is faster to prove and audit |

## 11. Acceptance evidence

The integrated safeguards are not complete until automated tests prove:

1. An exact in-scope action executes once.
2. An out-of-scope action never reaches the provider.
3. Per-action and cumulative limits hold under concurrency.
4. Wrong resource, provider, and counterparty are denied.
5. Expired, suspended, revoked, exhausted, and orphaned authority are denied.
6. A child cannot broaden any controlled dimension.
7. Parent revocation invalidates every tested dependent.
8. Unknown critical constraints fail closed.
9. Idempotent retry does not execute twice.
10. Context replay under a new request ID fails.
11. A forbidden provider field never reaches the agent.
12. Normal receipts and logs contain no test secret or raw prompt marker.
13. Provider timeout and ambiguous settlement reconcile safely.
14. Receipt modification breaks verification.
15. Derived state rebuilds from an empty projection database.
16. The public demo has no arbitrary shell, network client, live payment key, or private user data.
17. A clean environment can follow the README and complete the demo without hidden builder knowledge.

## 12. Design conclusion

The winning TaskFence architecture is not a reduced copy of DIDzM. It is the portable control primitive that John's prior systems were already pointing toward:

> Human intent becomes bounded authority. Every action and every disclosure must fit. Authority can be paused, exhausted, or revoked. Evidence remains useful without becoming a dossier.

TaskFence should ship this loop in ordinary software first, prove it with adversarial tests, and keep cryptographic authority as a clean upgrade rather than a prerequisite.
