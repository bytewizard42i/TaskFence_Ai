# TaskFence Ai Technical Packet for SuperGrok

> ARCHIVAL STATUS: Historical research packet prepared before the active standalone architecture was consolidated. It is retained intact for provenance and prior technical findings. It is not an implementation specification. Use MASTER_PLAN.md, PROPOSED_ARCHITECTURE.md, and DIDZM_SAFEGUARDS_INTEGRATION.md for the current build.

- **Prepared:** 2026-07-18
- **Product:** TaskFence Ai
- **Protocol:** TaskFence Protocol
- **Abbreviation:** TFA
- **Domain:** [TaskFence.me](https://taskfence.me)
- **Private repository:** [bytewizard42i/TaskFence_Ai](https://github.com/bytewizard42i/TaskFence_Ai)
- **Canonical WSL path:** `/home/js/DIDzMonolith/taskFence_Ai`

> This packet is intended to be pasted or supplied to SuperGrok for an independent architecture and security opinion. It deliberately distinguishes verified code, older design material, known gaps, and proposed TaskFence work.

## 1. The decision we are asking you to help make

We want to build TaskFence Ai as a marketable Codex security product that answers a normal human question:

> How can I give an Ai agent enough power to complete one task without giving it unrestricted power?

Our current answer is a layered product:

1. A plain-language task compiler turns user intent into an explicit grant.
2. A Codex plugin observes relevant lifecycle events and explains decisions.
3. An authoritative tool broker enforces the grant at the execution boundary.
4. AgenticDID binds authority to an agent without exposing the principal.
5. Midnight `scoped-grant v2` supplies capped, expiring, attenuating, revocable grants and proof-of-authority primitives.
6. An audit trail shows what was requested, allowed, denied, spent, and revoked.

We want your candid opinion on the smallest implementation that can become a coherent, runnable, high-impact hackathon product by the deadline.

## 2. One-sentence pitch

**TaskFence Ai keeps Ai agents inside the task they were given by compiling human intent into DID-rooted, narrowly scoped, time-bound, auditable, and revocable authority with per-action and cumulative limits.**

Short tagline:

**Give Ai power, without giving it free rein.**

## 3. What is verified today

### Existing foundation

The following components existed before TaskFence Ai:

- `midnight-modules/modules/scoped-grant/scoped_grant.compact`, labeled scoped-grant v2.
- AgenticDID identity, delegation design documents, SDK work, and demos.
- An AgenticDID proof-of-authority demo with a demoLand in-process simulator and a realDeal Midnight localnet adapter.
- A generated v2 contract artifact under `midnight-modules/build/scoped-grant`.

### Verified source provenance

| Source repository | Commit | Commit date | Working-tree observation |
|---|---|---:|---|
| `midnight-modules` | `fe7bdc04317e793fe99471b3ac42d2ba3fa3c3c9` | 2026-07-09 | Clean when inventoried |
| `AgenticDID` | `a2b41807d8992e6912817ac850763786dacecc74` | 2026-07-15 | Clean when inventoried, on `codex/docs-pruning-consolidation` |

### Verified demo result

On 2026-07-18, this command completed successfully:

```bash
cd /home/js/DIDzMonolith/AgenticDID/demo-proof-of-authority
npm run demoland
```

The demo successfully showed:

- grant issuance,
- an in-scope action being accepted,
- over-cap rejection,
- out-of-scope rejection,
- child delegation,
- larger-child-cap rejection,
- holder-key rejection,
- root revocation,
- child rejection after root revocation.

This is useful evidence, but it has an important version caveat described below.

## 4. Critical status distinction: current v2 source versus the working demo

The AgenticDID demo currently calls the older interface:

```text
issue_grant(grant_id, agent_public_key, scope, max_amount, expiry)
delegate(parent_id, child_id, sub_agent_public_key, scope, max_amount, expiry)
assert_authorized(grant_id, scope, amount)
```

Its managed generated type file confirms that older signature.

The current scoped-grant v2 source and the generated artifact in `midnight-modules/build/scoped-grant` expose:

```text
issue_grant(
  grant_id,
  agent_public_key,
  scope,
  per_action_cap,
  cumulative_cap,
  expiry,
  allowed_counterparty,
  custom_constraints_hash,
  custom_constraints_critical
)

delegate(
  parent_id,
  child_id,
  sub_agent_public_key,
  scope,
  per_action_cap,
  cumulative_cap,
  expiry,
  allowed_counterparty,
  custom_constraints_hash,
  custom_constraints_critical
)

assert_authorized(
  grant_id,
  scope,
  amount,
  counterparty,
  custom_constraints_ack
)

authorize_and_spend(
  grant_id,
  scope,
  amount,
  counterparty,
  custom_constraints_ack
)
```

Therefore, the successful demo validates the older compiled scoped-grant behavior. It does **not** yet validate the complete current v2 interface, cumulative accounting, counterparty binding, or custom constraints. One of the first TaskFence engineering tasks should be updating or replacing the adapter and adding v2-specific tests.

## 5. Preliminary security and correctness review

These are review findings, not accusations that the overall design is unsound. They are precisely the issues we want independent scrutiny on.

### Finding A: child scope is not attenuated in the current v2 `delegate` circuit

The contract accepts a child `scope` and stores it, but it does not compare that scope with the parent scope. A holder of a narrow parent grant can create a child with a different scope while keeping the numeric caps and expiry within bounds.

This conflicts with the contract's stated strict-attenuation guarantee.

**Likely fix direction:** use an exact-scope rule for the hackathon, or introduce a canonical scope hierarchy and prove that the child scope is a subset of the parent. Exact equality is smaller and safer for the first release.

### Finding B: intermediate cascade revocation is incomplete for deeper trees

Authorization checks the direct parent and the lineage root. Consider:

```text
root A -> child B -> grandchild C -> great-grandchild D
```

If B is revoked while A, C, and D remain in `active_grants`:

- C fails because its direct parent B is inactive.
- D can still pass because its direct parent C and lineage root A remain active.

Root revocation cascades, but revoking an intermediate node does not reliably kill the entire deeper subtree.

**Likely fix direction:** introduce a revocation generation or lineage epoch, maintain a provable ancestor-revocation accumulator, limit delegation depth and verify the full path, or model subtree revocation with a root-like revocation marker for every delegated branch.

### Finding C: the demo is stale relative to v2

The passing demo is valuable but does not exercise the current v2 interface. Marketing must not say v2 cumulative caps and custom constraints have been demonstrated until a v2 adapter and tests pass.

### Finding D: custom-constraint acknowledgement is not proof of evaluation

The current contract accepts an echoed constraints hash. Echoing proves that the caller knows the committed descriptor hash, but not that the action satisfies the descriptor. The actual constraint evaluator remains an off-chain trust boundary.

**Likely fix direction:** define deterministic constraint semantics and enforce them in the TaskFence broker. Only claim cryptographic enforcement for properties actually checked by the contract or proven by a circuit.

### Finding E: anyone can advance the contract epoch

`advance_epoch` is callable by anyone and increments the shared clock. Without a keeper authorization or time-binding rule, an attacker may be able to advance the epoch repeatedly and force grants to expire, producing a denial of service.

### Finding F: read-only authorization does not consume cumulative budget

`assert_authorized` intentionally performs no state update. Any real action path that treats it as final authorization without following through with `authorize_and_spend` can bypass lifetime accounting.

**TaskFence requirement:** the authoritative broker should perform decision, execution, and accounting as one controlled flow, or use idempotent reservations and receipts to prevent time-of-check versus time-of-use races.

### Finding G: privacy wording needs precision

The holder's secret and principal identity can remain hidden, but the contract intentionally discloses grant identifiers and policy inputs including scope hash, amount, counterparty commitment, and constraint acknowledgement. The phrase "verifier learns one bit" should mean that the verifier learns no additional holder or principal identity beyond the action inputs it already needs. It should not imply that the entire transaction reveals literally one bit.

### Finding H: grant IDs may be reused after revocation

`issue_grant` rejects only IDs that are currently active. Once an ID is removed from `active_grants`, the same ID can be issued again and overwrite its maps. This may create replay, audit, or stale-reference ambiguity.

### Finding I: DID-root authorization is not enforced inside this contract

Any caller can create a root grant. The circuit stores the caller key commitment as issuer but does not itself prove that the caller is a canonical DIDz principal. That binding must be performed by a higher layer or added to the contract.

### Finding J: parent budget reservations are not refunded

The source documents this as a conservative limitation. Revoking a child does not return its reserved cumulative budget to the parent. That is safe against overspending but can strand authority.

## 6. Current OpenAI Codex integration facts

These points were checked against the current Codex manual on 2026-07-18.

### Confirmed extension surfaces

- A Codex plugin has a required `.codex-plugin/plugin.json`.
- A plugin may include `skills/`, `hooks/`, `.mcp.json`, `.app.json`, and presentation assets.
- Plugin-bundled lifecycle hooks can be declared through `hooks/hooks.json`.
- Documented hook events include `PreToolUse`, `PermissionRequest`, and `PostToolUse`.
- `PreToolUse` can inspect arguments and can block or rewrite most local function-tool calls.
- MCP tools pass through the local hook path.
- Hosted tools such as WebSearch do not pass through that hook path.
- Some specialized tool paths may opt out.
- The official manual explicitly says hooks should be treated as a useful guardrail, not a complete enforcement boundary.

Official references:

- [Build Codex plugins](https://learn.chatgpt.com/docs/build-plugins)
- [Codex hooks](https://learn.chatgpt.com/docs/config-advanced#hooks)

### Terminology correction

The exact name `permissionDecision` was not found in the current Codex manual. The documented hook event is `PermissionRequest`. We should not design against an assumed `permissionDecision` API until an official schema or callable surface confirms it.

### Architecture consequence

A hook-only design would be incomplete. Our current recommendation is:

```text
User intent
  -> TaskFence policy compiler
  -> Human review and grant activation
  -> Codex PreToolUse hook for early interception
  -> TaskFence authoritative MCP broker or controlled tool proxy
  -> Grant evaluation and proof verification
  -> Allow, deny, or require human approval
  -> Controlled execution
  -> PostToolUse receipt and cumulative accounting
  -> Automatic completion or revocation
```

The plugin makes TaskFence visible and easy to install. The broker is the enforcement boundary. The Midnight grant is the portable authority primitive.

## 7. Proposed repository shape for the build

This is a proposal for review, not a completed implementation:

```text
TaskFence_Ai/
├── .codex-plugin/
│   └── plugin.json
├── hooks/
│   ├── hooks.json
│   └── taskfence_hook.ts
├── skills/
│   └── taskfence/
│       └── SKILL.md
├── packages/
│   ├── policy-schema/
│   ├── policy-compiler/
│   ├── decision-engine/
│   ├── grant-adapter/
│   ├── audit-log/
│   └── shared/
├── apps/
│   ├── mcp-server/
│   └── demo-web/
├── tests/
│   ├── policy/
│   ├── hooks/
│   ├── enforcement/
│   └── end-to-end/
├── docs/
│   ├── PROJECT_DECISIONS.md
│   ├── SUPERGROK_TECHNICAL_PACKET.md
│   ├── THREAT_MODEL.md
│   ├── DEMO_SCRIPT.md
│   └── HACKATHON_EVIDENCE.md
├── references/
│   └── SUPERGROK_SECOND_OPINION.md
├── .env.example
├── LICENSE
├── README.md
└── package.json
```

## 8. Proposed hackathon demonstration

A three-act demo can make the product understandable quickly:

### Act 1: State the task

The user says:

> Let Codex update only the README and tests in this repository. It may run the test command up to three times. It may not read `.env`, change deployment settings, push code, or spend money. Revoke access in ten minutes.

TaskFence shows the compiled fence in plain language and activates it.

### Act 2: Show useful power and hard boundaries

Codex:

- reads the permitted files,
- edits the README,
- runs the permitted tests,
- attempts an out-of-scope file read and is denied,
- attempts a forbidden command or network action and is denied,
- explains each decision.

### Act 3: Show portable proof and revocation

TaskFence shows:

- agent identity commitment,
- scope and counters,
- an authorization receipt,
- cumulative usage,
- one-click revocation,
- denial of a previously allowed action after revocation.

A second persona, such as travel booking with a budget and counterparty lock, can illustrate generality if time permits. The developer-workflow demo should remain the primary judging story.

## 9. Hackathon constraints that affect architecture

According to the [OpenAI Build Week official rules](https://openai.devpost.com/rules):

- Submission deadline: July 21, 2026 at 5:00 PM Pacific.
- The project must use Codex and GPT-5.6.
- The demo video should be under three minutes, public on YouTube, include audio, and explain both the project and the use of Codex and GPT-5.6.
- A repository URL is required. A private repository is allowed if shared with `testing@devpost.com` and `build-week-event@openai.com`.
- The README must explain collaboration with Codex and distinguish key human decisions.
- The submission needs the `/feedback` Codex Session ID for the project thread where most core functionality was built.
- A plugin or developer tool needs installation instructions, supported platforms, and a way to test without rebuilding.
- Pre-existing work must be clearly separated from meaningful new work produced during the hackathon.
- Technological implementation, design, potential impact, and idea quality are equally weighted.
- Judges may rely only on the description, images, and video, so the experience must be visually legible without setup.

## 10. Questions for SuperGrok

Please answer candidly and prioritize what can actually ship.

1. Is the hook plus authoritative MCP broker architecture the right Codex-native enforcement shape?
2. What is the smallest credible policy schema for the hackathon?
3. Should v1 enforce exact child-scope equality, or is a safe subset vocabulary realistic in the remaining time?
4. What is the cleanest fix for intermediate cascade revocation?
5. Should the demo use the existing Midnight contract directly, a local deterministic enforcement mirror plus proof receipts, or both?
6. How should we demonstrate cumulative caps without introducing a fragile chain dependency?
7. Which TaskFence decisions should fail closed, and which should ask for human approval?
8. What are the top bypass paths in the proposed architecture?
9. Which one demo story will score best across implementation, design, impact, and novelty?
10. What must be real on video, and what can honestly be labeled simulated?
11. Which source files below should become shared packages versus adapters?
12. What should we explicitly cut from the hackathon build?
13. What exact tests would make you believe the enforcement claim?
14. How should we explain the relationship among TaskFence Ai, AgenticDID, DIDzM, and Midnight without confusing normal users?
15. What would make this feel like a product rather than a protocol demonstration?

## 11. Selected source hashes

| File | SHA-256 |
|---|---|
| `midnight-modules/modules/scoped-grant/README.md` | `76a899be86a440955d11be7c5f75befa7f2fca5193112526a87a4c162714c221` |
| `midnight-modules/modules/scoped-grant/scoped_grant.compact` | `51ea88c8f4a346ff224d8456daf565160ab3f23f00ecc8430bf93401a069a398` |
| `AgenticDID/README.md` | `740cdbbd1e652839d21c6a372c52bffed293f5ae22f2ef716c808415f78f8213` |
| `AgenticDID/agentic-did/docs/AGENT_DELEGATION_WORKFLOW.md` | `5defa70a89b1fc0efeaefb7464c55aee6719a67a1aa15857eb9d2f86e4fc89c2` |
| `AgenticDID/demo-proof-of-authority/README.md` | `90156e1e7c65e905d91d7db6a69026121777ee4776481f89533ec65c78dba177` |
| `AgenticDID/demo-proof-of-authority/demoLand/simulator.js` | `f803db0e9d41a9520566d84e4cebba2dfa77097a2a4eea03d11a2b0b1116c1ad` |
| `AgenticDID/demo-proof-of-authority/shared/scenario.js` | `1accac2451c1ca7d4cef4e80278ee9748154e49ed4149ba33b81ba385e0389a6` |
| `AgenticDID/demo-proof-of-authority/realDeal/adapter.js` | `a9365a79cc361065aa7432c90c24678266744e35ffdda6f9af89f4984475d19f` |

## 12. Full requested source contents

The files below are copied in full from John's canonical WSL repositories for private technical review. Only trailing whitespace is normalized. Comments, naming, capitalization, and terminology remain unchanged. The hashes above identify the exact canonical source files.

## 12.1. midnight-modules scoped-grant README

**Canonical source path:** `/home/js/DIDzMonolith/midnight-modules/modules/scoped-grant/README.md`

````markdown
# scoped-grant (v2)

**The DIDz / AgenticDID delegation engine.** A principal issues an agent a *grant*, a
scoped, capped, expiring capability, and agents can delegate strictly-narrower
grants to sub-agents. Verifiers demand a zero-knowledge proof of authority and
learn exactly one bit: *authorized, in scope, unexpired*. Never who the
principal is, never the delegation chain, never sibling grants.

This is the reference-implementation slice for the AgenticDID protocol spec
(`AgenticDID/spec/AGENTICDID_SPEC.md`) and the planned **privacy-preserving
delegation profile** for DIF's KYA-OS agentic identity stack (see
`AgenticDID/docs/DIF_STANDARDIZATION_PLAN.md`).

## Circuits

| Circuit | Who calls it | What it does |
|---|---|---|
| `issue_grant(grant_id, agent_public_key, scope, per_action_cap, cumulative_cap, expiry, allowed_counterparty, custom_constraints_hash, custom_constraints_critical)` | principal | Issues a root grant to an agent (by key commitment) |
| `delegate(parent_id, child_id, sub_agent_public_key, scope, per_action_cap, cumulative_cap, expiry, allowed_counterparty, custom_constraints_hash, custom_constraints_critical)` | grant holder | **Attenuation**, child caps/expiry never exceed the parent's, and the child's cumulative cap is **reserved out of the parent's budget** up front |
| `assert_authorized(grant_id, scope, amount, counterparty, custom_constraints_ack)` | agent | **The proof of authority**, read-only, the binary ZK answer verifiers consume; does NOT consume budget |
| `authorize_and_spend(grant_id, scope, amount, counterparty, custom_constraints_ack)` | agent (at execution) | Same checks, then adds `amount` to `grant_cumulative_spent` |
| `revoke_grant(grant_id)` | issuer | Kills a grant; revoking a **root cascades to the whole tree** |
| `advance_epoch()` | keeper/cron | Advances the epoch clock (liveness-timer pattern) |

## v2 additions (July 2026, per John's ruling)

- **Two separate spending properties**, both optional, both enforced when set:
  `per_action_cap` (max per single action) and `cumulative_cap` (max lifetime
  total, tracked in `grant_cumulative_spent`). Sentinel: max `Uint<64>`
  (`18446744073709551615`) = unlimited; `0` is a valid "no spending" cap.
- **Budget reservation on delegation**: a finite parent's remaining budget is
  debited by the child's whole cumulative cap at `delegate` time, so a $50
  parent can never fan out five $50 children.
- **Counterparty binding**: `allowed_counterparty` locks a grant to one
  counterparty id (zero bytes = any). Locked parents force the same lock on
  children.
- **Custom-constraints extension slot**: `custom_constraints_hash` commits to
  an off-chain canonical descriptor for properties we haven't thought of yet;
  `custom_constraints_critical` follows the X.509 critical-extension rule
  (critical = callers must acknowledge the exact hash; non-critical = advisory,
  callers may explicitly ignore with zero). Keeps extensions interoperable:
  one shared format, unknown-but-critical = reject.

## Privacy model

- Grant ids and policy metadata (scope hash, max_amount, expiry, lineage) are public.
- **Holders and issuers are stored as derived key commitments**; possession of
  the underlying secret is proven in zero knowledge via the
  `local_secret_key()` witness, following the `recovery-core` pattern.
- Scope descriptors go on-chain only as hashes (e.g. `H("purchase:groceries")`).

## v1 caveats (honest edges)

- **Cascade revocation is root + direct-parent deep.** Revoking a root grant
  kills its entire tree (lineage check); revoking a mid-tree grant kills it and
  its direct children, but not deeper descendants. Full-ancestor-walk or
  epoch-per-lineage designs are the upgrade path.
- **Keeper-driven epochs**, not block time (same caveat as `liveness-timer`).
- **Grant ids are caller-supplied** and public. Pairwise-DID unlinkability and
  per-context nullifiers (via `commitment-nullifier`) are the upgrade path for
  hiding grant-graph topology.
- **Reserved child budget is not refunded** to the parent when a child is
  revoked (conservative by design; refund flow is an upgrade path).
- **Custom constraints are acknowledgment-enforced**, not evaluated on-chain:
  the chain proves the caller committed to the exact descriptor; evaluating the
  descriptor's rules is verifier-side. On-chain evaluation of registered
  constraint types is the upgrade path.

## Reuse

AgenticDID (primary), SmartCart's Alist, SnapBooksAi's accountant agent,
selectConnect (scoped contact grants, a contact link IS a grant with
`scope=contact:reveal`, counterparty-locked, expiring, revocable), DIDz
(credential-presentation grants), EventRevolution (attendee access grants),
ProMingle / SouLink (introduction + disclosure grants).

## Compilation

v2 compiled clean against compact CLI 0.5.x / compiler 0.31.1 with **full ZK
key generation** (prover/verifier keys for all 6 state circuits):

```bash
compact compile modules/scoped-grant/scoped_grant.compact build/scoped-grant
```
````

## 12.2. scoped-grant v2 Compact contract

**Canonical source path:** `/home/js/DIDzMonolith/midnight-modules/modules/scoped-grant/scoped_grant.compact`

````compact
pragma language_version >= 0.16 && <= 0.23;

import CompactStandardLibrary;

// ===== scoped-grant v2: the DIDz / AgenticDID delegation engine =====
//
// WHAT THIS CONTRACT IS
//   A principal (human or organization) issues an agent a GRANT: a scoped,
//   capped, expiring capability ("keycard + debit card"). Agents can DELEGATE
//   strictly-narrower child grants to sub-agents (attenuation), and any
//   verifier can demand a zero-knowledge proof of authority.
//   Grant ids and policy metadata are public; WHO holds a grant is not —
//   holders are stored as derived key commitments and proven in zero knowledge.
//
// WHAT'S NEW IN v2 (July 2026, per John's ruling)
//   1. TWO SEPARATE spending properties (both optional, both enforced if set):
//        grant_per_action_cap   — max amount for ANY SINGLE action
//        grant_cumulative_cap   — max TOTAL across the grant's whole lifetime
//   2. grant_cumulative_spent  — running total, updated by authorize_and_spend
//   3. Counterparty binding    — a grant may be locked to one counterparty
//   4. Custom-constraints slot — a standardized extension point for properties
//        we haven't thought of yet (hash-committed descriptor + critical flag)
//   5. Delegation now RESERVES budget: when a parent delegates a child with a
//        cumulative cap, that amount is deducted from the parent's remaining
//        budget up front, so a $50 parent can never fan out five $50 children.
//
// SENTINEL VALUES (how "not set" is encoded — read this before debugging!)
//   Amount caps:    18446744073709551615 (the max Uint<64>) means UNLIMITED.
//                   0 is a VALID cap meaning "no spending allowed at all".
//   Bytes fields:   pad(32, "") — thirty-two zero bytes — means "not set":
//                   zero parent  = this is a root grant
//                   zero counterparty = any counterparty is allowed
//                   zero constraints  = no custom constraints attached
//
// WHO CALLS WHAT (call map for debugging)
//   issue_grant          <- a principal's wallet (creates a root grant)
//   delegate             <- an agent holding a parent grant (creates a child)
//   assert_authorized    <- verifiers, READ-ONLY check (no state change)
//   authorize_and_spend  <- verifiers/merchant flows that must count spending
//   revoke_grant         <- the issuer of that grant (cascades to the subtree)
//   advance_epoch        <- a keeper/cron (the shared clock)
//   derive_public_key    <- SDKs/demos, pure helper (no state)
//
// This is the reference implementation for AgenticDID/spec/AGENTICDID_SPEC.md
// and the KYA-OS L2/L3 privacy profile.

// ---------------------------------------------------------------------------
// PUBLIC STATE (everything here is world-readable on-chain)
// ---------------------------------------------------------------------------

// The set of live (unrevoked) grant ids. Removing an id here IS revocation.
export ledger active_grants: Set<Bytes<32>>;

// grant id -> key commitment of the agent that HOLDS (may use) the grant.
export ledger grant_holder: Map<Bytes<32>, Bytes<32>>;

// grant id -> key commitment of whoever ISSUED the grant (may revoke it).
export ledger grant_issuer: Map<Bytes<32>, Bytes<32>>;

// grant id -> parent grant id. Zero bytes = this is a ROOT grant.
export ledger grant_parent: Map<Bytes<32>, Bytes<32>>;

// grant id -> the lineage ROOT grant id (for one-step cascade revocation checks).
export ledger grant_root: Map<Bytes<32>, Bytes<32>>;

// grant id -> hash of the scope descriptor, e.g. H("purchase:groceries").
export ledger grant_scope: Map<Bytes<32>, Bytes<32>>;

// grant id -> cap on any SINGLE action. Max-Uint64 sentinel = unlimited.
export ledger grant_per_action_cap: Map<Bytes<32>, Uint<64>>;

// grant id -> cap on TOTAL spending over the grant's lifetime. Max-Uint64 = unlimited.
export ledger grant_cumulative_cap: Map<Bytes<32>, Uint<64>>;

// grant id -> total already spent (and budget reserved by delegations).
// Only authorize_and_spend and delegate ever increase this.
export ledger grant_cumulative_spent: Map<Bytes<32>, Uint<64>>;

// grant id -> counterparty id this grant is locked to. Zero bytes = any.
// (A counterparty id is a hash/commitment agreed off-chain, e.g. a merchant id.)
export ledger grant_allowed_counterparty: Map<Bytes<32>, Bytes<32>>;

// grant id -> hash of a canonical CUSTOM CONSTRAINTS descriptor (the extension
// point). The descriptor itself lives off-chain in the standard format; only
// its hash is committed here. Zero bytes = no custom constraints.
export ledger grant_custom_constraints_hash: Map<Bytes<32>, Bytes<32>>;

// grant id -> is the custom constraints block CRITICAL?
//   true  = a caller MUST acknowledge (echo) the exact constraints hash,
//           proving it fetched and evaluated the descriptor. No ack, no pass.
//   false = advisory; callers may acknowledge OR explicitly ignore (send zero).
// This mirrors the X.509 critical-extension rule and keeps custom properties
// interoperable: everyone shares one format, unknown-but-critical = reject.
export ledger grant_custom_constraints_critical: Map<Bytes<32>, Boolean>;

// grant id -> expiry epoch. The grant stops verifying once epoch reaches this.
export ledger grant_expiry: Map<Bytes<32>, Uint<64>>;

// Keeper-driven clock (liveness-timer pattern). advance_epoch() ticks it.
export ledger epoch: Counter;

// ---------------------------------------------------------------------------
// PRIVATE INPUTS
// ---------------------------------------------------------------------------

// The caller's secret key, provided locally by the prover; never on-chain.
witness local_secret_key(): Bytes<32>;

// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------

// Derive a public key commitment from a secret key. Exported as a pure circuit
// so demos/SDKs can compute commitments through the contract itself instead of
// reimplementing the hash off-chain. Same domain tag across all mm modules.
export circuit derive_public_key(sk: Bytes<32>): Bytes<32> {
  return persistentHash<Vector<2, Bytes<32>>>([
    pad(32, "midnight:mm:pk:"),
    sk
  ]);
}

// The caller's own key commitment (secret key stays in the witness).
circuit caller_public_key(): Bytes<32> {
  return derive_public_key(local_secret_key());
}

// The UNLIMITED sentinel for amount caps: the max value a Uint<64> can hold.
// (Module-level consts are rejected by the compiler, so this is a circuit.)
circuit unlimited_amount(): Uint<64> {
  return 18446744073709551615;
}

// ---------------------------------------------------------------------------
// ISSUE: a principal creates a ROOT grant for an agent
// ---------------------------------------------------------------------------
// Called by: the principal's wallet.
// Writes:    every grant_* map above, keyed by grant_id.
// Sentinels: pass unlimited_amount() (max Uint<64>) for a cap you don't want,
//            pad(32, "") for "any counterparty" / "no custom constraints".
export circuit issue_grant(
  grant_id: Bytes<32>,
  agent_public_key: Bytes<32>,
  scope: Bytes<32>,
  per_action_cap: Uint<64>,
  cumulative_cap: Uint<64>,
  expiry: Uint<64>,
  allowed_counterparty: Bytes<32>,
  custom_constraints_hash: Bytes<32>,
  custom_constraints_critical: Boolean
): [] {
  // Circuit parameters count as private inputs until disclosed; all grant
  // policy metadata here is intentionally public, so we disclose it.
  // The public_ prefix marks the disclosed (publicly visible) copy.
  const public_grant_id = disclose(grant_id);
  assert(!active_grants.member(public_grant_id), "Grant id already in use");

  active_grants.insert(public_grant_id);
  grant_holder.insert(public_grant_id, disclose(agent_public_key));
  grant_issuer.insert(public_grant_id, disclose(caller_public_key()));
  grant_parent.insert(public_grant_id, pad(32, ""));      // zero = root grant
  grant_root.insert(public_grant_id, public_grant_id);    // a root is its own root
  grant_scope.insert(public_grant_id, disclose(scope));
  grant_per_action_cap.insert(public_grant_id, disclose(per_action_cap));
  grant_cumulative_cap.insert(public_grant_id, disclose(cumulative_cap));
  grant_cumulative_spent.insert(public_grant_id, 0);      // nothing spent yet
  grant_allowed_counterparty.insert(public_grant_id, disclose(allowed_counterparty));
  grant_custom_constraints_hash.insert(public_grant_id, disclose(custom_constraints_hash));
  grant_custom_constraints_critical.insert(public_grant_id, disclose(custom_constraints_critical));
  grant_expiry.insert(public_grant_id, disclose(expiry));
}

// ---------------------------------------------------------------------------
// DELEGATE (attenuation): a grant holder creates a strictly-narrower child
// ---------------------------------------------------------------------------
// Called by: the agent that HOLDS parent_id (proven in zero knowledge).
// Rules enforced here (every one is an assert below):
//   - the parent is live and the caller holds it
//   - child per-action cap  <= parent per-action cap
//   - child cumulative cap  <= parent's REMAINING budget (cap - spent)
//   - child expiry          <= parent expiry
//   - if the parent is counterparty-locked, the child keeps the same lock
//   - if the parent carries CRITICAL custom constraints, the child carries
//     the identical constraints (conservative: no silent loosening)
// BUDGET RESERVATION: when the parent has a finite cumulative cap, the child's
// whole cumulative cap is deducted from the parent's budget immediately, so
// the delegation tree can never spend more than the root allowed.
export circuit delegate(
  parent_id: Bytes<32>,
  child_id: Bytes<32>,
  sub_agent_public_key: Bytes<32>,
  scope: Bytes<32>,
  per_action_cap: Uint<64>,
  cumulative_cap: Uint<64>,
  expiry: Uint<64>,
  allowed_counterparty: Bytes<32>,
  custom_constraints_hash: Bytes<32>,
  custom_constraints_critical: Boolean
): [] {
  const public_parent_id = disclose(parent_id);
  const public_child_id = disclose(child_id);
  assert(active_grants.member(public_parent_id), "Parent grant not active");
  assert(!active_grants.member(public_child_id), "Child grant id already in use");
  assert(
    disclose(caller_public_key() == grant_holder.lookup(public_parent_id)),
    "Caller does not hold the parent grant"
  );

  // --- attenuation checks: the child can never exceed the parent ---
  const public_per_action_cap = disclose(per_action_cap);
  const public_cumulative_cap = disclose(cumulative_cap);
  const public_expiry = disclose(expiry);
  assert(
    public_per_action_cap <= grant_per_action_cap.lookup(public_parent_id),
    "Child per-action cap exceeds parent"
  );
  const parent_cumulative_cap = grant_cumulative_cap.lookup(public_parent_id);
  const parent_cumulative_spent = grant_cumulative_spent.lookup(public_parent_id);
  // A parent with the UNLIMITED sentinel has no budget to reserve against.
  // A finite parent must have enough REMAINING budget to cover the child cap
  // (compare in widened arithmetic so nothing can overflow).
  assert(
    parent_cumulative_cap == unlimited_amount()
      || parent_cumulative_spent + public_cumulative_cap <= parent_cumulative_cap,
    "Child cumulative cap exceeds parent remaining budget"
  );
  assert(
    public_expiry <= grant_expiry.lookup(public_parent_id),
    "Child expiry exceeds parent"
  );

  // --- counterparty lock: a locked parent's children stay locked the same ---
  const parent_counterparty = grant_allowed_counterparty.lookup(public_parent_id);
  const public_counterparty = disclose(allowed_counterparty);
  assert(
    parent_counterparty == pad(32, "") || public_counterparty == parent_counterparty,
    "Child counterparty differs from parent lock"
  );

  // --- critical custom constraints are inherited verbatim, never dropped ---
  const parent_constraints = grant_custom_constraints_hash.lookup(public_parent_id);
  const parent_critical = grant_custom_constraints_critical.lookup(public_parent_id);
  const public_constraints = disclose(custom_constraints_hash);
  const public_critical = disclose(custom_constraints_critical);
  assert(
    !parent_critical || (public_constraints == parent_constraints && public_critical),
    "Child must inherit parent's critical custom constraints"
  );

  // --- reserve the child's budget out of the parent (finite parents only) ---
  const reserved_spent = parent_cumulative_cap == unlimited_amount()
    ? parent_cumulative_spent
    : ((parent_cumulative_spent + public_cumulative_cap) as Uint<64>);
  grant_cumulative_spent.insert(public_parent_id, reserved_spent);

  // --- record the child grant ---
  active_grants.insert(public_child_id);
  grant_holder.insert(public_child_id, disclose(sub_agent_public_key));
  grant_issuer.insert(public_child_id, disclose(caller_public_key()));
  grant_parent.insert(public_child_id, public_parent_id);
  grant_root.insert(public_child_id, grant_root.lookup(public_parent_id));
  grant_scope.insert(public_child_id, disclose(scope));
  grant_per_action_cap.insert(public_child_id, public_per_action_cap);
  grant_cumulative_cap.insert(public_child_id, public_cumulative_cap);
  grant_cumulative_spent.insert(public_child_id, 0);
  grant_allowed_counterparty.insert(public_child_id, public_counterparty);
  grant_custom_constraints_hash.insert(public_child_id, public_constraints);
  grant_custom_constraints_critical.insert(public_child_id, public_critical);
  grant_expiry.insert(public_child_id, public_expiry);
}

// ---------------------------------------------------------------------------
// SHARED AUTHORIZATION CHECKS (used by both authorization circuits below)
// ---------------------------------------------------------------------------
// One place for the rule book, so read-only and spending verification can
// never drift apart. Asserts (in order, so failures point at the rule):
//   1. grant is live            5. counterparty matches any lock
//   2. caller holds the grant   6. custom constraints acknowledged if critical
//   3. scope matches            7. grant not expired
//   4. amount within per-action 8. parent + root still live (cascade check)
//      AND cumulative-remaining
circuit check_authorized(
  public_grant_id: Bytes<32>,
  public_scope: Bytes<32>,
  public_amount: Uint<64>,
  public_counterparty: Bytes<32>,
  public_constraints_ack: Bytes<32>
): [] {
  assert(active_grants.member(public_grant_id), "Grant not active");
  assert(
    disclose(caller_public_key() == grant_holder.lookup(public_grant_id)),
    "Caller does not hold this grant"
  );
  assert(grant_scope.lookup(public_grant_id) == public_scope, "Out of scope");

  // Rule 4a: single-action ceiling.
  assert(
    public_amount <= grant_per_action_cap.lookup(public_grant_id),
    "Amount exceeds per-action cap"
  );
  // Rule 4b: lifetime ceiling — spent so far plus this action must fit.
  // (Widened arithmetic: the sum cannot overflow before the compare.)
  assert(
    grant_cumulative_spent.lookup(public_grant_id) + public_amount
      <= grant_cumulative_cap.lookup(public_grant_id),
    "Amount exceeds cumulative cap remaining"
  );

  // Rule 5: counterparty lock (zero stored = any counterparty allowed).
  const locked_counterparty = grant_allowed_counterparty.lookup(public_grant_id);
  assert(
    locked_counterparty == pad(32, "") || public_counterparty == locked_counterparty,
    "Wrong counterparty for this grant"
  );

  // Rule 6: custom constraints. Passing means one of:
  //   - the grant has no constraints (stored hash is zero), or
  //   - the caller echoed the exact stored hash (it fetched + evaluated the
  //     off-chain descriptor and attests the action satisfies it), or
  //   - the constraints are NON-critical and the caller explicitly ignores
  //     them by sending zero.
  const stored_constraints = grant_custom_constraints_hash.lookup(public_grant_id);
  const constraints_ok =
    stored_constraints == pad(32, "")
    || public_constraints_ack == stored_constraints
    || (!grant_custom_constraints_critical.lookup(public_grant_id)
        && public_constraints_ack == pad(32, ""));
  assert(constraints_ok, "Custom constraints not acknowledged");

  // Rule 7: the clock.
  assert(epoch.read() < grant_expiry.lookup(public_grant_id), "Grant expired");

  // Rule 8: cascade revocation — the direct parent (if any) and the lineage
  // root must both still be live. Revoking a root kills the whole tree.
  const parent_grant_id = grant_parent.lookup(public_grant_id);
  assert(
    parent_grant_id == pad(32, "") || active_grants.member(parent_grant_id),
    "Parent grant revoked"
  );
  assert(
    active_grants.member(grant_root.lookup(public_grant_id)),
    "Root grant revoked"
  );
}

// ---------------------------------------------------------------------------
// PROOF OF AUTHORITY, READ-ONLY: "could this action go through right now?"
// ---------------------------------------------------------------------------
// Called by: verifiers who only need the yes/no bit (no spending recorded).
// A verifier learns exactly one bit: this caller is authorized for this scope,
// amount, and counterparty, right now. Not who the principal is, not the
// delegation chain, not any sibling grants.
// NOTE: read-only means the cumulative budget is NOT consumed here — use
// authorize_and_spend when the action actually happens.
export circuit assert_authorized(
  grant_id: Bytes<32>,
  scope: Bytes<32>,
  amount: Uint<64>,
  counterparty: Bytes<32>,
  custom_constraints_ack: Bytes<32>
): [] {
  check_authorized(
    disclose(grant_id),
    disclose(scope),
    disclose(amount),
    disclose(counterparty),
    disclose(custom_constraints_ack)
  );
}

// ---------------------------------------------------------------------------
// PROOF OF AUTHORITY + SPEND: the action is happening, count it
// ---------------------------------------------------------------------------
// Called by: transaction flows at the moment of execution (e.g. checkout).
// Runs every check in check_authorized, then adds the amount to the grant's
// cumulative_spent. This is THE ONLY circuit (besides delegate's budget
// reservation) that increases grant_cumulative_spent.
export circuit authorize_and_spend(
  grant_id: Bytes<32>,
  scope: Bytes<32>,
  amount: Uint<64>,
  counterparty: Bytes<32>,
  custom_constraints_ack: Bytes<32>
): [] {
  const public_grant_id = disclose(grant_id);
  const public_amount = disclose(amount);
  check_authorized(
    public_grant_id,
    disclose(scope),
    public_amount,
    disclose(counterparty),
    disclose(custom_constraints_ack)
  );
  // Safe to cast back to Uint<64>: check_authorized proved
  // spent + amount <= cumulative_cap, which itself fits in Uint<64>.
  const new_spent =
    (grant_cumulative_spent.lookup(public_grant_id) + public_amount) as Uint<64>;
  grant_cumulative_spent.insert(public_grant_id, new_spent);
}

// ---------------------------------------------------------------------------
// REVOKE: the issuer of a grant can revoke it at any time
// ---------------------------------------------------------------------------
// Revoking a root grant cascades to the entire delegation tree, because
// check_authorized rule 8 requires the parent and root to still be live.
// NOTE: budget reserved for already-delegated children is NOT refunded to the
// parent on revocation in v1 (documented caveat — conservative by design).
export circuit revoke_grant(grant_id: Bytes<32>): [] {
  const public_grant_id = disclose(grant_id);
  assert(active_grants.member(public_grant_id), "Grant not active");
  assert(
    disclose(caller_public_key() == grant_issuer.lookup(public_grant_id)),
    "Caller did not issue this grant"
  );
  active_grants.remove(public_grant_id);
}

// ---------------------------------------------------------------------------
// CLOCK: anyone (in practice a keeper/cron) advances the epoch
// ---------------------------------------------------------------------------
// NOTE (v1 caveat): keeper-driven epochs, same as the liveness-timer module.
export circuit advance_epoch(): [] {
  epoch.increment(1);
}
````

## 12.3. AgenticDID repository README

**Canonical source path:** `/home/js/DIDzMonolith/AgenticDID/README.md`

**Status note:** This is ecosystem and product context. Marketing statements are not substitutes for executable verification.

````markdown
<div align="center">

# AgenticDID

### *The Identity Layer for the Agentic Web*

**Privacy-preserving identity, authority, and bounded delegation for Ai agents, powered by zero-knowledge proofs on [Midnight Network](https://midnight.network).**

[![Built on Midnight](https://img.shields.io/badge/Built_on-Midnight_Network-6C3FC5?style=for-the-badge)](https://midnight.network)
[![Powered by DIDz](https://img.shields.io/badge/Powered_by-DIDz.io-3B82F6?style=for-the-badge)]()
[![Status](https://img.shields.io/badge/Status-Prototype_and_Architecture-D97706?style=for-the-badge)]()
[![License](https://img.shields.io/badge/License-Apache_2.0-D97706?style=for-the-badge)](./LICENSE)

**Domains**: AgenticDID.io · AgenticDID.me

</div>

> **Midnight technical rule:** Follow the [DIDzM technical reference policy](../DIDzMonolith-docs/midnight/MIDNIGHT_TECHNICAL_REFERENCE_POLICY.md) for version-matched Compact syntax, SDK behavior, and evidence labels.

---

## The Problem

AI agents are everywhere, shopping, scheduling, negotiating, managing portfolios. But how do you know the agent contacting your bank is *actually authorized by you*? How does the bank verify that without learning everything about you?

Traditional identity systems authenticate in one direction and expose everything. In an agentic world, that's a disaster.

---

## The DIDzM Premise

The world's digital verification system is on its head. You must submit large
amounts of personal information to prove a single thing — something that is
really just a yes-or-no question:

> *Does this person meet this minimum (or maximum) requirement?*

Midnight flips this by answering **only the necessary question** with
mathematical certainty of truthfulness for the asker:

- Are you old enough?
- Are you a non-felon?
- Do you have an XYZ degree?
- Do you have a valid driver's license?
- Do you live within X miles of the job you are applying for?
- Do you have allergies?
- Do you have medical insurance?
- Do you qualify for this loan?
- Do you have a reputation for XYZ?
- Do you rightfully own this asset?
- Do you have the authority to open this door?

Every question above is a **yes or no**. Today, answering any one of them
requires surrendering your full identity, your documents, your history, and your
privacy to a stranger who will store it in a database that will eventually be
breached. DIDzM answers each with a zero-knowledge proof — mathematically
certain, cryptographically verifiable, and revealing **nothing** beyond the
answer itself. AgenticDID extends this same principle to **AI agents**: an agent
can prove it is authorized to act, without revealing by whom, for what, or how
much.

---

## The Solution

AgenticDID gives every participant, human, AI agent, or smart object, a **cryptographically verifiable decentralized identifier (DID)** with zero-knowledge delegation proofs.

- A human authorizes an agent with a **delegation credential**
- The agent proves authority to any verifier via **ZK proof**, without revealing the human's identity
- **Multi-party mutual authentication**, both sides verify each other
- **Spoof transaction system**, 80% noise queries make it impossible for adversaries to distinguish real verifications
- **Listen In Mode**, toggle transparency to hear agent-to-agent communications in real-time

## Position in the Four-Engine DIDzM System

AgenticDID is the agent-authority engine in DIDzM. It consumes root identity and
issuer primitives from DIDz, then owns scoped grants, delegation, attenuation,
revocation, and proof of authority for autonomous agents. It does not redefine
the DIDz root, RWAz ownership semantics, or HelixCTW data-layer behavior.

| Tier | Subject | Vertical |
|------|---------|----------|
| **Human** | Individual people | DIDz.io, KYCz |
| **Organization** | Businesses, institutions, governments | DIDz.io org tier |
| **Agent** | Autonomous Ai agents | **AgenticDID** *(this repo)* |
| **Animal** | Living non-human subjects | PetProData, EquinePro |
| **Object / RWA** | Real-world assets and instruments | cross-cutting (Edda Labs RWA patterns) |

The Trust Triangle (Holder ↔ Trusted Issuer ↔ Verifier) is identical across all tiers. What changes per tier is the **binding primitive** (biometrics for humans, microchip/RFID for animals, serial number or cryptographic anchor for objects, delegation credentials chained from a principal for agents) and the **assertion vocabulary** (age and residency for humans, lineage and provenance for animals, capability and authority for agents). AgenticDID inherits trust from a DIDz human or organization principal via ZK delegation proofs, so an agent's authority is provably bounded by what its principal granted.

> One system, four engines. AgenticDID owns agent identity and authority.
> Shipping and implementation claims below refer to repository prototypes unless
> a reproducible build, test, and deployment record is linked.

See [DIDz Subjects table](https://github.com/bytewizard42i/didz-dapp-system#subjects-of-didz--who-or-what-can-have-an-identity) for the canonical tier definitions.

## What Makes AgenticDID Unique

The status labels in this table describe repository feature implementations and
demos. They are not, by themselves, evidence of audited or production deployment.

| Feature | Description | Status |
|---------|-------------|--------|
| **Spoof Transactions** | 80% fake verification queries mask real activity, no other DID system has this | ✅ Implemented |
| **Listen In Mode** | Toggle real-time TTS of agent communications for full transparency | ✅ Implemented |
| **Results-Focused UX** | Users state goals ("Send $50"), system auto-selects the right agent | ✅ Implemented |
| **Mutual Authentication** | Bidirectional trust chains: User ↔ Agent ↔ Service | ✅ Implemented |
| **ZK Delegation Proofs** | Prove agent authority without revealing the delegator | 🔄 Phase 2 |

## Architecture

```
AgenticDID
├── agentic-did/                    # Core application
│   ├── contracts/                  # Compact smart contracts
│   │   ├── AgenticDIDRegistry.compact
│   │   ├── CredentialVerifier.compact
│   │   └── ProofStorage.compact
│   ├── docs/                       # Comprehensive documentation
│   │   ├── VISION_SUMMARY.md       # 3-minute overview
│   │   ├── AGENT_DELEGATION_WORKFLOW.md
│   │   ├── MIDNIGHT_INTEGRATION_PLAN.md
│   │   └── TWO_REPO_STRATEGY.md
│   ├── ai-studio-generated/        # Frontend components
│   ├── scripts/                    # Build, deploy, test
│   └── package.json
├── docs/
│   └── SELECTCONNECT_INTEGRATION.md
├── KYCZ_BINDING_STACK.md           # KYCz integration architecture
├── KYCZ_BIOMETRIC_VERIFICATION.md  # Biometric ZK proof design
└── PP_DIDZ_VISION_MANIFESTO.md     # DIDz Protocol vision
```

## Smart Contracts (Compact)

Three Midnight smart contracts form the on-chain identity layer:

- **AgenticDIDRegistry**, Register and manage DIDs for humans, agents, and objects
- **CredentialVerifier**, Verify delegation credentials with ZK proofs
- **ProofStorage**, Store and retrieve proof attestations on-chain

## Quick Start

```bash
git clone git@github.com:bytewizard42i/AgenticDID_io_me.git AgenticDID
cd AgenticDID/agentic-did
./docker-quickstart.sh
# Frontend: http://localhost:5175
# API: http://localhost:8787
```

**Try it:**
1. Click "Send $50" → Banker agent → ✅ Verified
2. Click "Book Flight" → Traveler agent → ✅ Verified
3. Toggle "Listen In Mode" → Hear agents communicate via TTS
4. Select Rogue agent → Any action → ❌ Revoked credential detected

## Roadmap

| Phase | What | When | Status |
|-------|------|------|--------|
| **Phase 1** | AI agent identity, spoof transactions, Listen In Mode | Q3 2025 | ✅ Complete |
| **Phase 2** | Human identity via DIDz, biometric ZK proofs, QR verification | Q1 2026 | 🔄 In Progress |
| **Phase 3** | Agentic commerce, declarative intents, agent marketplace | Q2 2026 | 📋 Planned |
| **Phase 4** | Cross-chain universal identity layer | Q3 2026 | 📋 Planned |
| **Phase 5** | Complete Fi ecosystem infrastructure | 2027+ | 🔮 Vision |

## Ecosystem Integration

AgenticDID is part of the **DIDz ecosystem**, 22 privacy-preserving products on Midnight:

| Integration | How |
|-------------|-----|
| **[DIDz.io](https://github.com/bytewizard42i/didz-dapp-system)** | Foundation identity protocol, AgenticDID extends DIDs to AI agents |
| **[KYCz](https://github.com/bytewizard42i/KYCz_us_app)** | Biometric verification layer for human-agent binding |
| **[realVote](https://github.com/bytewizard42i/realVote)** | Agents can vote on behalf of humans with delegation proofs |
| **[SelectConnect](https://github.com/bytewizard42i/selectConnect_app_pro)** | Safe contact sharing between agents and humans |
| **[DIDzMonolith](https://github.com/bytewizard42i/DIDzMonolith)** | Master orchestration repo for the full ecosystem |

## Documentation

- **[Vision Summary](./agentic-did/docs/VISION_SUMMARY.md)**, 3-minute overview of AgenticDID and the Fi ecosystem
- **[Agent Delegation Workflow](./agentic-did/docs/AGENT_DELEGATION_WORKFLOW.md)**, How humans delegate to agents
- **[Midnight Integration Plan](./agentic-did/docs/MIDNIGHT_INTEGRATION_PLAN.md)**, Real Midnight SDK integration
- **[Current Scope](./agentic-did/docs/CURRENT_SCOPE.md)**, What works now vs. what's coming
- **[KYCz Biometric Verification](./KYCZ_BIOMETRIC_VERIFICATION.md)**, Biometric ZK proof design for human-agent binding

---

**Built by**: [EnterpriseZK Labs LLC](https://enterprisezk.com) · John Santi
**Built with**: Alice 🌟, Cassie 💜, Cara ✨, Casie 🌙, and Penny 🎀

---

## DIDz Ecosystem

This project is part of the DIDz ecosystem, a suite of privacy-preserving
identity, credential, and application tools built on Midnight Network.

![DIDz Ecosystem Map](docs/DIDz-ecosystem-map.png)

See the full ecosystem map above, or visit [didz.io](https://didz.io) for details.

---

## The Existential Threat

![The Existential Threat](docs/media/existential-threat.jpg)

The convergence of autonomous Ai, mass surveillance, and centralized identity databases creates an existential threat to human autonomy. Every digital interaction becomes a data point in someone else's database. Every Ai agent operates without verifiable accountability. Every centralized identity system is a breach waiting to happen.

**DIDzMonolith is the architectural answer.** Four engines, one ecosystem, zero-knowledge proofs on Midnight Network:

| Engine | Role | What It Proves |
|--------|------|----------------|
| **DIDz** | Root identity layer | Who you are, without revealing who you are |
| **AgenticDID** | Agent authority layer | That an Ai agent is authorized, without revealing by whom |
| **RWAz** | Object/asset identity layer | What an asset is and who owns it, without exposing ownership data |
| **HelixCTW** | Data-layer engine | Query and manage private data, without exposing raw facts |

**This project** is part of the DIDzMonolith ecosystem, built on these four engines. The existential threat is real. The architecture is ready.

---

## Regulatory Compliance

This project is part of the DIDzMonolith ecosystem and inherits the four-engine ZK architecture (DIDz + AgenticDID + RWAz + HelixCTW) that provides privacy-by-design advantages for regulatory compliance.

**Applicable frameworks**: SOC 2, ISO 27001, PCI DSS, HIPAA, MiCA — depending on product function and jurisdiction.

**Full compliance deep dive**: [`DIDzMonolith-docs/compliance/REGULATORY_COMPLIANCE_DEEP_DIVE.md`](../DIDzMonolith-docs/compliance/REGULATORY_COMPLIANCE_DEEP_DIVE.md) — engine-by-engine control mappings, product compliance matrix, and implementation roadmap.

**MiCA regulatory notes**: [`DIDzMonolith-docs/compliance/MICA_REGULATORY_NOTES.md`](../DIDzMonolith-docs/compliance/MICA_REGULATORY_NOTES.md) — EU crypto-asset regulation product-by-product matrix.

---
````

## 12.4. AgenticDID delegation workflow design document

**Canonical source path:** `/home/js/DIDzMonolith/AgenticDID/agentic-did/docs/AGENT_DELEGATION_WORKFLOW.md`

**Status note:** This is a broad design document and may predate scoped-grant v2. Treat it as intent and vocabulary, not proof of current implementation.

````markdown
# 🤝 Agent Delegation Workflow - Real-World Use Case

**AgenticDID.io Multi-Party Authentication & Delegation**

---

## 📋 Overview

This document describes the complete workflow for **mutual authentication** and **delegation chains** in AgenticDID.io, using a real-world scenario: a user's personal AI agent checking their bank account balance.

---

## 🎭 The Actors

### 1. **User (John)**
- Human user who owns accounts and data
- Has a verified digital identity (DID)
- Delegates authority to their personal AI agent

### 2. **Comet (Personal AI Agent)**
- Lives in local state on user's device
- Powered by LLM (can be local or cloud)
- Remembers user settings, desires, conversations
- Acts on behalf of the user for authorized tasks
- Must prove its DID to interact with external services

### 3. **BOA Agent (Bank of America AI Agent)**
- Represents Bank of America's services
- Trusted issuer and verifier of DIDs
- Verifies both agent authenticity AND user authorization
- Provides account information only to authorized parties

---

## 🔐 The Trust Model

### **Three-Layer Verification**

```
┌─────────────────────────────────────────────────────────────┐
│                    TRUST ESTABLISHMENT                       │
└─────────────────────────────────────────────────────────────┘

1. USER ↔ COMET (Mutual DID Verification)
   ├─ User proves DID to Comet
   ├─ Comet proves DID to User
   └─ ✓ Bidirectional trust established

2. USER → COMET (Delegation)
   ├─ User signs delegation proof (Merkle proof)
   ├─ Grants specific scopes: [bank:read, bank:transfer]
   ├─ Sets expiration time
   └─ ✓ Comet authorized to act on behalf of User

3. COMET ↔ BOA AGENT (Mutual DID + Delegation Verification)
   ├─ BOA Agent proves DID via ZKP
   ├─ Comet verifies with BOA (trusted issuer)
   ├─ BOA Agent verifies Comet's DID
   ├─ BOA Agent verifies User's delegation to Comet
   └─ ✓ Secure channel for banking operations
```

---

## 📖 Complete Workflow: "Check My Account Balance"

### **Phase 1: Initial Setup (One-Time)**

#### Step 1.1: User Proves Identity to Comet (Initial Session)
```
User opens AgenticDID app
→ Signs challenge with User's DID wallet (Lace)
→ Comet verifies signature
→ ✓ User authenticated for basic session
```

**What happens:**
- User's DID wallet (e.g., Lace) signs a challenge
- Comet verifies the signature matches User's public key
- Session established: "This is the real John"
- **Scope**: Read-only operations, browsing, queries

**Note**: This initial authentication is sufficient for non-sensitive operations like:
- Browsing information
- Reading public data
- Querying balances (display only)
- General conversation with Comet

#### Step 1.2: Comet Proves Identity to User
```
Comet generates its DID proof
→ Signs challenge with Comet's private key
→ User's app verifies Comet's DID signature
→ Checks Comet's DID against known/trusted list
→ ✓ Comet authenticated
```

**What happens:**
- Comet's DID is verified against a registry or user's trusted list
- Ensures no malware is impersonating Comet
- Trust established: "This is my real Comet agent"

**Security Log Entry:**
```json
{
  "timestamp": "2025-10-23T06:34:00Z",
  "event": "mutual_authentication",
  "parties": ["user:john", "agent:comet"],
  "status": "success",
  "proof_hashes": ["0x4a3b...", "0x8f2c..."]
}
```

---

### **Phase 1.3: Continuous Authentication & Agent Integrity**

#### Security Monitoring (Ongoing)
```
Comet continuously monitors:
→ Session validity (not expired)
→ No unauthorized process modifications
→ DID credential status (not revoked)
→ Network connection integrity
→ ✓ Agent integrity maintained
```

**What happens:**
- Comet performs self-checks to ensure it hasn't been compromised
- Monitors for tampering, injection attacks, or process hijacking
- If anomaly detected → requires fresh user authentication
- Provides assurance to external agents that Comet is trustworthy

**Security Log Entry:**
```json
{
  "timestamp": "2025-10-23T06:34:30Z",
  "event": "integrity_check",
  "agent": "agent:comet",
  "status": "verified",
  "checks": [
    "process_integrity",
    "credential_validity",
    "session_active",
    "no_tampering_detected"
  ]
}
```

---

### **Phase 2: Delegation Setup**

#### Step 2.1: User Delegates Authority to Comet
```
User grants Comet permissions
→ Creates delegation credential:
   - Delegator: User's DID
   - Delegate: Comet's DID
   - Scopes: [bank:read, bank:transfer, travel:book]
   - Expiration: 30 days
   - Revocable: Yes
→ User signs with private key
→ Merkle proof generated (delegation chain)
→ ✓ Comet now authorized to act for User
```

**Delegation Credential Structure:**
```typescript
{
  type: "DelegationCredential",
  issuer: "did:midnight:user:john:0x4a3b...",
  subject: "did:midnight:agent:comet:0x8f2c...",
  claims: {
    delegatedScopes: [
      "bank:read",
      "bank:transfer:max_1000_usd",
      "travel:book"
    ],
    restrictions: {
      maxTransactionAmount: "1000.00 USD",
      requireConfirmation: ["bank:transfer"]
    }
  },
  issuedAt: 1729654440000,
  expiresAt: 1732246440000,
  revocable: true,
  proof: {
    type: "MerkleProof",
    root: "0xabcd1234...",
    path: [...],
    signature: "user-signature"
  }
}
```

**Security Log Entry:**
```json
{
  "timestamp": "2025-10-23T06:35:00Z",
  "event": "delegation_granted",
  "delegator": "user:john",
  "delegate": "agent:comet",
  "scopes": ["bank:read", "bank:transfer", "travel:book"],
  "expiration": "2025-11-22T06:35:00Z",
  "merkle_root": "0xabcd1234..."
}
```

---

### **Phase 3: Task Execution - "Check My Balance"**

#### Step 3.1: User Issues Command
```
User: "Comet, check my BOA account balance"
→ Comet receives task
→ Classifies operation: SENSITIVE (requires external agent interaction)
→ Identifies required scope: bank:read
→ Checks delegation: ✓ User granted bank:read
→ Triggers step-up authentication
```

**Operation Classification:**
- **Non-Sensitive (Standard Auth)**: Local queries, browsing, information lookup
- **Sensitive (Step-Up Required)**: External agent interactions, transactions, data sharing

#### Step 3.2: Step-Up Authentication (Biometric/2FA)
```
Comet: "To access your BOA account, please verify your identity"
→ User receives biometric prompt OR 2FA challenge
→ User provides:
   Option A: Fingerprint/FaceID scan
   Option B: Hardware token (YubiKey)
   Option C: TOTP code (Authenticator app)
→ Comet verifies step-up credential
→ ✓ Advanced authorization confirmed
→ Fresh proof generated (includes timestamp)
```

**Why This Matters:**
1. **User Presence Verification**: Proves user is actively authorizing this specific action
2. **Session Hijacking Prevention**: Even if session was compromised, attacker can't complete sensitive operations
3. **Merchant Protection**: External agents (BOA) can trust the authorization is legitimate
4. **Fraud Reduction**: Multi-factor verification reduces chargebacks and disputes
5. **Regulatory Compliance**: Meets strong customer authentication (SCA) requirements

**Step-Up Proof Structure:**
```typescript
type StepUpProof = {
  userDID: string;
  sessionID: string;
  operation: string;        // "bank:read", "bank:transfer", etc.
  biometricHash?: string;   // Hash of biometric data (if used)
  totpVerified?: boolean;   // If TOTP was used
  hardwareToken?: string;   // If hardware key was used
  timestamp: number;        // When verification occurred
  expiresIn: number;        // Short TTL (60-300 seconds)
  signature: string;        // User's signature over all fields
};
```

**Security Log Entry:**
```json
{
  "timestamp": "2025-10-23T06:36:10Z",
  "event": "step_up_authentication",
  "user": "user:john",
  "agent": "agent:comet",
  "operation": "bank:read",
  "method": "biometric_fingerprint",
  "status": "success",
  "proof_ttl": 120,
  "proof_hash": "0x9a4f..."
}
```

#### Step 3.3: Comet Contacts BOA Agent
```
Comet → Requests connection to BOA Agent
BOA Agent → Returns challenge
Comet → Verifies BOA Agent's DID FIRST (see Step 3.4)
Comet → Presents credentials to verified BOA Agent:
   1. Comet's DID proof
   2. User's delegation credential (Merkle proof)
   3. User's step-up authentication proof (biometric/2FA)
   4. Comet's integrity attestation
   5. Proof of task authorization
```

**Critical Security Order:**
1. ✅ Comet verifies BOA Agent is legitimate (prevents phishing)
2. ✅ Only then does Comet share user's sensitive proofs
3. ✅ This protects user data from being sent to fake agents

#### Step 3.4: BOA Agent Proves Its Identity (BEFORE Receiving User Data)
```
BOA Agent → Presents its DID credential
→ Includes ZKP (Zero-Knowledge Proof):
   - "I am authorized by Bank of America"
   - Signed by BOA's trusted issuer key
   - Proof verified against BOA's on-chain registry
→ Comet verifies via AgenticDID app
→ App queries Midnight contract:
   - Is this DID registered to BOA?
   - Is the issuer signature valid?
   - Is the credential active (not revoked)?
→ ✓ ZKP confirmed: This is the real BOA agent
```

**Comet notifies User:**
```
Comet: "✓ Verified: Connected to official Bank of America agent"
```

**Security Log Entry:**
```json
{
  "timestamp": "2025-10-23T06:36:15Z",
  "event": "external_agent_verified",
  "agent": "boa:official",
  "verifier": "agent:comet",
  "zkp_status": "valid",
  "issuer": "bank_of_america_root",
  "contract_address": "0xMINOKAWA..."
}
```

#### Step 3.5: BOA Verifies Comet & User Authorization
```
BOA Agent receives Comet's request
→ Verifies Comet's DID:
   - Is Comet's DID signature valid?
   - Is Comet's credential active?
   - Is Comet's integrity attestation valid?
→ Verifies User's delegation to Comet:
   - Merkle proof validation
   - Is User's signature valid?
   - Does delegation include bank:read scope?
   - Is delegation still active (not expired/revoked)?
→ Verifies User's step-up authentication:
   - Was biometric/2FA recently performed?
   - Is step-up proof timestamp fresh? (<5 min)
   - Is step-up proof signature valid?
   - Does step-up proof match this specific operation?
→ Checks User's identity against BOA records:
   - Does User own this account?
   - Is User's DID registered with BOA?
→ ✓ All checks passed

**BOA's Confidence Level:**
- ✅ User is who they claim (DID verified)
- ✅ User recently authorized this action (biometric/2FA)
- ✅ Agent is legitimate and not compromised (integrity check)
- ✅ Delegation is valid and scoped correctly
- ✅ Low fraud risk - safe to proceed
```

**BOA's Verification Logic:**
```typescript
async function verifyAgentRequest(request: AgentRequest): Promise<boolean> {
  // 1. Verify agent's DID
  const agentValid = await verifyDID(request.agentDID);
  if (!agentValid) return false;

  // 2. Verify delegation from user to agent
  const delegation = request.delegationProof;
  const merkleValid = await verifyMerkleProof(
    delegation.root,
    delegation.path,
    delegation.signature,
    request.userDID
  );
  if (!merkleValid) return false;

  // 3. Check delegation scope
  if (!delegation.scopes.includes(request.requiredScope)) {
    return false;
  }

  // 4. Check delegation is active
  if (Date.now() > delegation.expiresAt) return false;
  if (await isRevoked(delegation.credHash)) return false;

  // 5. Verify step-up authentication (CRITICAL FOR SENSITIVE OPS)
  const stepUp = request.stepUpProof;
  if (!stepUp) return false; // Required for external interactions

  // Check step-up is recent (within 5 minutes)
  const stepUpAge = Date.now() - stepUp.timestamp;
  if (stepUpAge > 300000) return false; // 5 min max

  // Verify step-up signature
  const stepUpValid = await verifySignature(
    stepUp.signature,
    request.userDID,
    stepUp
  );
  if (!stepUpValid) return false;

  // Verify step-up matches this operation
  if (stepUp.operation !== request.requiredScope) return false;

  // 6. Verify agent integrity attestation
  const integrityValid = await verifyIntegrityAttestation(
    request.agentDID,
    request.integrityProof
  );
  if (!integrityValid) return false;

  // 7. Verify user owns the account
  const userOwnsAccount = await checkAccountOwnership(
    request.userDID,
    request.accountId
  );

  return userOwnsAccount;
}
```

**Security Log Entry:**
```json
{
  "timestamp": "2025-10-23T06:36:18Z",
  "event": "delegation_verified",
  "verifier": "boa:official",
  "agent": "agent:comet",
  "user": "user:john",
  "scope_requested": "bank:read",
  "merkle_proof_valid": true,
  "delegation_active": true,
  "authorization": "granted"
}
```

#### Step 3.6: BOA Returns Account Balance
```
BOA Agent → Returns balance to Comet
Comet → Logs transaction
Comet → Presents result to User
```

**Comet to User:**
```
Comet: "Your BOA checking account balance is $2,847.53"
       "Last verified: 2 seconds ago"
       "✓ All security checks passed"
```

**Security Log Entry:**
```json
{
  "timestamp": "2025-10-23T06:36:20Z",
  "event": "task_completed",
  "task": "check_balance",
  "agent": "agent:comet",
  "external_service": "boa:official",
  "user": "user:john",
  "status": "success",
  "audit_trail": [
    "mutual_auth_user_comet",
    "delegation_verified",
    "boa_agent_verified",
    "balance_retrieved"
  ]
}
```

---

## 🔒 Security Guarantees

### **1. No Impersonation**
- ✅ User cannot be impersonated (requires private key signature + biometric/2FA)
- ✅ Comet cannot be impersonated (DID verification + integrity checks)
- ✅ BOA Agent cannot be impersonated (ZKP from trusted issuer)

### **2. Malware Protection**
- ✅ Malicious software cannot pretend to be Comet (DID must match registry)
- ✅ Compromised Comet detected via integrity monitoring
- ✅ Phishing agents cannot impersonate BOA (ZKP verification fails)
- ✅ Step-up auth prevents malware from acting even with session access

### **3. Unauthorized Access Prevention**
- ✅ Comet cannot act without user delegation
- ✅ Delegation is scope-limited (can't transfer if only granted read)
- ✅ Delegation is time-bound (expires after 30 days)
- ✅ User can revoke delegation at any time
- ✅ **Step-up authentication required for sensitive operations**
- ✅ **Biometric/2FA proves user presence at time of action**

### **4. Session Hijacking Prevention**
- ✅ Standard session auth insufficient for external interactions
- ✅ Step-up proof expires in 5 minutes (short TTL)
- ✅ Fresh biometric/2FA required per sensitive operation
- ✅ Attacker with stolen session still blocked from transactions

### **5. Privacy Preservation**
- ✅ ZKPs reveal minimal information ("I'm authorized" without exposing all credentials)
- ✅ Selective disclosure (BOA only sees relevant scopes, not all user data)
- ✅ On-chain privacy (Midnight's ZK technology hides sensitive details)
- ✅ Biometric data never shared (only hash or verification result)

### **6. Audit Trail**
- ✅ Every verification step is logged
- ✅ Logs are cryptographically signed
- ✅ Immutable record on-chain (optional)
- ✅ User can review all agent actions
- ✅ Step-up authentication events tracked

### **7. Merchant & Service Provider Protection**
- ✅ **Fraud Reduction**: Multi-factor verification drastically reduces chargebacks
- ✅ **Non-Repudiation**: User cannot deny authorizing action (biometric proof)
- ✅ **Regulatory Compliance**: Meets PSD2/SCA requirements for strong authentication
- ✅ **Lower Liability**: Merchants protected from "my agent was hacked" disputes
- ✅ **Trust Signals**: BOA can adjust risk scoring based on auth strength
- ✅ **Reduced Losses**: Prevents unauthorized transfers and fraudulent purchases

---

## 🛠️ Technical Components

### **Required Proofs**

#### 1. **User-to-Comet Authentication (Initial Session)**
```typescript
type MutualAuthProof = {
  userProof: {
    did: string;
    challenge: string;
    signature: string;  // User signs challenge with Lace wallet
    timestamp: number;
  };
  agentProof: {
    did: string;
    challenge: string;
    signature: string;  // Comet signs challenge
    timestamp: number;
  };
};
```

#### 1.5 **Step-Up Authentication (Per Sensitive Operation)**
```typescript
type StepUpAuthProof = {
  userDID: string;
  sessionID: string;
  operation: string;           // Specific operation being authorized

  // One or more of these methods:
  biometric?: {
    type: 'fingerprint' | 'faceID' | 'retina';
    hash: string;              // Hash of biometric template (never raw data)
    deviceID: string;          // Trusted device identifier
    timestamp: number;
  };

  totp?: {
    verified: boolean;         // TOTP code verified
    issuer: string;            // Authenticator app issuer
    timestamp: number;
  };

  hardwareKey?: {
    keyID: string;             // YubiKey or similar
    challenge: string;         // Hardware key challenge
    response: string;          // Signed response
    timestamp: number;
  };

  // Common fields:
  timestamp: number;           // When step-up occurred
  expiresAt: number;           // Short TTL (1-5 minutes)
  nonce: string;               // Prevent replay attacks
  signature: string;           // User's signature over all fields
};
```

#### 2. **Delegation Credential (Merkle Proof)**
```typescript
type DelegationCredential = {
  issuer: string;      // User's DID
  subject: string;     // Comet's DID
  scopes: string[];    // [bank:read, bank:transfer, ...]
  issuedAt: number;
  expiresAt: number;
  revocable: boolean;
  merkleProof: {
    root: string;      // Merkle root of delegation chain
    path: string[];    // Proof path
    signature: string; // User's signature
  };
};
```

#### 3. **ZKP for Agent Authenticity**
```typescript
type AgentZKP = {
  agentDID: string;
  issuer: string;           // Trusted issuer (e.g., "boa_root")
  claim: "authorized_agent";
  proof: string;            // Zero-knowledge proof
  contractAddress: string;  // On-chain registry
  timestamp: number;
};
```

---

## 📊 Workflow Diagram

```
┌─────────────┐
│    USER     │
│   (John)    │
└─────┬───────┘
      │
      │ 1. Mutual DID Authentication
      ├──────────────────────────┐
      │                          ▼
      │                    ┌─────────────┐
      │                    │    COMET    │
      │                    │  (AI Agent) │
      │                    └─────┬───────┘
      │                          │
      │ 2. Delegate Authority    │
      │    (Merkle Proof)        │
      ├─────────────────────────>│
      │                          │
      │                          │ 3. Task: "Check Balance"
      │                          │
      │                          │ 4. Request → BOA Agent
      │                          ├──────────────────┐
      │                          │                  ▼
      │                          │            ┌─────────────┐
      │                          │            │  BOA AGENT  │
      │ 6. Confirm ZKP           │            │  (Official) │
      │ <────────────────────────┤            └─────┬───────┘
      │    "✓ Real BOA"          │                  │
      │                          │                  │
      │                          │ 5. BOA Proves DID (ZKP)
      │                          │ <─────────────────┤
      │                          │    via Midnight Contract
      │                          │                  │
      │                          │                  │
      │                          │ 7. Verify Delegation
      │                          │ ─────────────────>│
      │                          │    (Merkle Proof) │
      │                          │                  │
      │                          │ 8. Return Balance│
      │                          │ <─────────────────┤
      │                          │   "$2,847.53"    │
      │ 9. Display Result        │                  │
      │ <────────────────────────┤                  │
      │   "Balance: $2,847.53"   │                  │
      │   "✓ Verified"           │                  │
      └──────────────────────────┴──────────────────┘

All interactions logged with cryptographic proofs
```

---

## 🔄 Revocation Scenarios

### **User Revokes Comet's Delegation**
```typescript
// User decides to revoke Comet's access
await revokeDelgation({
  delegator: userDID,
  delegate: cometDID,
  reason: "No longer needed"
});

// Comet's next request to BOA will fail:
// → BOA checks on-chain revocation registry
// → Finds delegation is revoked
// → Returns: "Unauthorized - delegation revoked"
```

### **BOA Detects Compromised Agent**
```typescript
// BOA discovers a security issue with Comet
await revokeAgentCredential({
  agentDID: cometDID,
  issuer: boaRootIssuer,
  reason: "Security vulnerability detected"
});

// All future verifications fail until Comet updates
```

---

## 💡 Key Innovations

### **1. Bidirectional Trust**
Unlike traditional systems where only the service verifies the user, both parties verify each other.

### **2. Multi-Layered Authentication**
- **Layer 1**: Initial session (standard DID auth) → Low-risk operations only
- **Layer 2**: Step-up authentication (biometric/2FA) → Required for sensitive operations
- **Layer 3**: Continuous integrity monitoring → Agent self-checks for compromise

### **3. Operation-Based Security Escalation**
- Browsing web, reading docs → Standard auth
- Checking balance display → Standard auth
- Transferring money, booking travel → **Step-up required**
- Sharing sensitive data → **Step-up required**

### **4. Delegation Chain with Fresh Consent**
Users delegate authority to agents, BUT agents must prove user's **recent active consent** for sensitive operations via biometric/2FA.

### **5. Trusted Issuer Network**
Major services (BOA, airlines, etc.) become trusted issuers who verify agent authenticity.

### **6. Zero-Knowledge Verification**
Agents prove they're authorized without revealing all credentials.

### **7. Merchant Protection Built-In**
External services receive cryptographic proof of:
- User identity (DID)
- Recent user presence (fresh biometric/2FA)
- Agent legitimacy (integrity attestation)
- Proper authorization (delegation + step-up)

### **8. Comprehensive Audit Trail**
Every interaction is logged, signed, and optionally stored on-chain.

---

## 🎯 For Hackathon Judges

### **Why This Matters**

1. **Real-World Problem**: As AI agents become common, we need secure ways to:
   - Verify agent authenticity (prevent malware)
   - Prove user presence for sensitive operations (prevent session hijacking)
   - Delegate authority safely (user control)
   - Audit agent actions (transparency)
   - Protect merchants from fraud (reduce chargebacks)

2. **Privacy-First Design**:
   - Zero-knowledge proofs minimize data exposure
   - Selective disclosure (only show what's needed)
   - On-chain privacy via Midnight Network
   - Biometric data never leaves device (only verification result shared)

3. **Scalable Architecture**:
   - Works for any service (banking, travel, healthcare, e-commerce)
   - Supports complex delegation chains
   - Revocation and expiration built-in
   - Configurable security levels per operation type

4. **User Empowerment**:
   - Users control what agents can do (delegation scopes)
   - Users must actively consent to sensitive operations (biometric/2FA)
   - Clear audit trails
   - Easy revocation

5. **Merchant & Provider Benefits**:
   - **Fraud Prevention**: Multi-factor proof reduces unauthorized transactions
   - **Lower Chargebacks**: Non-repudiation via biometric evidence
   - **Regulatory Compliance**: Meets SCA/PSD2 strong authentication requirements
   - **Risk Management**: Adjust transaction limits based on auth strength
   - **Customer Trust**: Users feel safe knowing additional verification protects them

---

## 🚀 Next Steps

### **Phase 2 Implementation**
1. Deploy `AgenticDIDRegistry` contract to Midnight devnet
2. Implement AgenticDID.io as trusted DID issuer
3. Implement Merkle proof generation for delegation chains
4. **Add step-up authentication system:**
   - Biometric integration (WebAuthn API)
   - TOTP support (authenticator apps)
   - Hardware key support (FIDO2/U2F)
5. **Build privacy protection system:**
   - Spoof transaction generator (80% white noise)
   - Background spoof generation (continuous)
   - Privacy-preserving verification wrapper
6. Build operation classifier (sensitive vs non-sensitive)
7. Implement agent integrity monitoring
8. Add on-chain revocation registry (private state)
9. Build Lace wallet integration for user DID management
10. Implement selective disclosure proof system
11. Create audit log viewer UI with step-up event tracking
12. Add multi-party workflow to demo
13. Implement merchant verification dashboard

**Privacy Features (Critical):**
- Zero-knowledge verification (no query logging)
- Spoof transactions prevent timing analysis
- Selective disclosure for action proofs
- Private ownership mapping in contract

---

## 📚 Related Documentation

- **[README.md](./README.md)** - Project overview
- **[PHASE2_IMPLEMENTATION.md](./PHASE2_IMPLEMENTATION.md)** - Midnight integration guide
- **[MIDNIGHT_INTEGRATION_GUIDE.md](./MIDNIGHT_INTEGRATION_GUIDE.md)** - Technical architecture

---

**Built for Midnight Network Hackathon**
*Empowering users to safely delegate to AI agents with privacy-preserving proofs*
````

## 12.5. Proof-of-authority demo README

**Canonical source path:** `/home/js/DIDzMonolith/AgenticDID/demo-proof-of-authority/README.md`

````markdown
# AgenticDID, Proof of Authority Demo

> **"Prove the mandate, not the man."**

A 3-act demonstration of the AgenticDID delegation engine (`scoped-grant`):
a principal issues her agent a scoped, capped, expiring grant; the agent
transacts and delegates a narrower grant to a sub-agent; the principal revokes
once and the whole delegation tree dies. Verifiers learn exactly **one bit**.

This is proposal artifact #3 in the [DIF standardization plan](../docs/DIF_STANDARDIZATION_PLAN.md),
alongside the [protocol spec](../spec/AGENTICDID_SPEC.md) and the
[reference implementation](../../midnight-modules/modules/scoped-grant/).

## Quick start (demoLand, zero setup)

```bash
npm install
npm run demoland
```

No Docker, no network, deterministic. Runs in seconds.

## Quick start (realDeal, real ZK proofs on a live localnet)

```bash
npm install
npm run compile-contract-zk   # full compile: prover/verifier keys (not in git)
npm run infra:up              # node + indexer + proof server (Docker)
npm run realdeal              # same 3 acts, real proofs (~2 min)
npm run infra:down            # when done (add :reset to wipe chain state)
```

## demoLand vs realDeal

Per the DIDzMonolith [demoLand/realDeal convention](./docs/DEMOLAND_VS_REALDEAL.md):

| | demoLand | realDeal |
|---|---|---|
| Contract logic | **real compiled circuits** (`scoped_grant.compact`, compactc 0.31.1) | same |
| Chain | in-process via `@midnight-ntwrk/compact-runtime` | Midnight localnet (node + proof server + indexer) |
| ZK proofs | not generated (circuit asserts still enforced) | real proofs |
| Setup | none | Docker |
| Status | ✅ working | ✅ working |

The storyline lives **once** in `shared/scenario.js`; both modes are thin
orchestrators over it.

## Layout

```
shared/     scenario.js (the 3 acts) + narrator.js, written once
demoLand/   simulator.js (compact-runtime adapter) + run.js
realDeal/   wallet.js + adapter.js (midnight-js localnet) + run.js + infra/ (compose)
contract/   managed/, skip-zk output (in git); managed-zk/, full ZK output (not in git)
docs/       DEMOLAND_VS_REALDEAL.md
```

**WSL note:** the compose file uses a bridge network with published ports ,
`network_mode: host` containers are unreachable from WSL under Docker Desktop.

To regenerate the compiled contract after editing the module:
`npm run compile-contract`.
````

## 12.6. demoLand compiled-contract simulator adapter

**Canonical source path:** `/home/js/DIDzMonolith/AgenticDID/demo-proof-of-authority/demoLand/simulator.js`

**Demo-key note:** Any actor secrets in this file are deterministic demonstration values, not production credentials.

````javascript
// =============================================================================
// demoLand/simulator.js — the demoLand backend adapter.
//
// This drives the REAL compiled scoped-grant contract (the same circuits that
// run on Midnight) in-process via @midnight-ntwrk/compact-runtime. Nothing
// about the contract logic is mocked — every assert in the demo is enforced
// by the actual compiled circuit code. What's simulated is only the CHAIN:
// there is no node, no proof server, no indexer, and no ZK proof generation.
// realDeal swaps this adapter for one backed by a live localnet.
// =============================================================================

import crypto from 'node:crypto';
import * as rt from '@midnight-ntwrk/compact-runtime';
import { Contract, pureCircuits } from '../contract/managed/index.js';

// Deterministic 32-byte value from a label — used for demo actor secret keys
// and demo grant ids/scope hashes. Deterministic = reproducible recordings.
function bytes32(label) {
  return new Uint8Array(crypto.createHash('sha256').update(label).digest());
}

export function makeSimulatorAdapter() {
  // --- The actors. Each has a secret key; the contract only ever sees
  //     commitments (derive_public_key hashes) of these.
  const secrets = {
    alice:   bytes32('demo:secret:alice'),   // the PRINCIPAL
    alist:   bytes32('demo:secret:alist'),   // her agent
    helper:  bytes32('demo:secret:helper'),  // the sub-agent
    mallory: bytes32('demo:secret:mallory'), // the attacker
  };

  // --- The witness: when a circuit asks for local_secret_key(), hand it the
  //     CURRENT actor's secret from private state. This mirrors how a real
  //     wallet supplies witnesses during proof generation.
  const witnesses = {
    local_secret_key: (witnessContext) => [
      witnessContext.privateState,
      witnessContext.privateState.secretKey,
    ],
  };

  // --- Deploy the contract in-process: build its initial ledger state and a
  //     circuit context we thread through every call (the "chain state").
  const contract = new Contract(witnesses);
  const coinPublicKey = '0'.repeat(64); // dummy zswap key; unused by these circuits
  const ctor = contract.initialState(
    rt.createConstructorContext({ secretKey: secrets.alice }, coinPublicKey)
  );
  let context = rt.createCircuitContext(
    rt.dummyContractAddress(),
    coinPublicKey,
    ctor.currentContractState.data,
    ctor.currentPrivateState
  );

  // Run one circuit, keep the updated chain state, surface contract rejections.
  function call(name, ...args) {
    const out = contract.circuits[name](context, ...args);
    context = out.context;
    return out.result;
  }

  return {
    as(actorName) {
      // Actor switch = swap whose secret key the witness will supply.
      context.currentPrivateState = { secretKey: secrets[actorName] };
    },
    deriveKey(actorName) {
      // Compute the key commitment through the contract's own pure circuit.
      return pureCircuits.derive_public_key(secrets[actorName]);
    },
    scopeHash: (label) => bytes32(`scope:${label}`),
    grantId:   (label) => bytes32(`grant:${label}`),

    issueGrant: (id, agentPublicKey, scope, maxAmount, expiry) =>
      call('issue_grant', id, agentPublicKey, scope, maxAmount, expiry),
    delegate: (parentId, childId, subAgentPublicKey, scope, maxAmount, expiry) =>
      call('delegate', parentId, childId, subAgentPublicKey, scope, maxAmount, expiry),
    assertAuthorized: (id, scope, amount) =>
      call('assert_authorized', id, scope, amount),
    revokeGrant: (id) => call('revoke_grant', id),
    advanceEpoch: () => call('advance_epoch'),
  };
}
````

## 12.7. Shared proof-of-authority scenario

**Canonical source path:** `/home/js/DIDzMonolith/AgenticDID/demo-proof-of-authority/shared/scenario.js`

**Demo-key note:** Any actor secrets in this file are deterministic demonstration values, not production credentials.

````javascript
// =============================================================================
// shared/scenario.js — THE 3-ACT STORY, WRITTEN ONCE
//
// Per the DIDzMonolith demoLand/realDeal convention, this file contains the
// entire demo storyline and NO backend logic. Both demoLand (in-process
// simulation) and realDeal (live Midnight localnet) run this exact script
// through an adapter, so the story can never drift between the two modes.
//
// The adapter interface every backend must provide:
//   as(actorName)                      -> switch which actor signs the next call
//   deriveKey(actorName)               -> the actor's public key commitment (Bytes<32>)
//   issueGrant(id, agentPublicKey, scope, maxAmount, expiry)
//   delegate(parentId, childId, subAgentPublicKey, scope, maxAmount, expiry)
//   assertAuthorized(id, scope, amount) -> throws if the proof fails
//   revokeGrant(id)
//   advanceEpoch()                     -> advance the epoch clock by 1
//   scopeHash(label)                   -> Bytes<32> hash of a scope label
//   grantId(label)                     -> deterministic Bytes<32> id for the demo
// =============================================================================

export async function runScenario(adapter, say) {
  const GROCERIES = adapter.scopeHash('purchase:groceries');
  const ROOT = adapter.grantId('grant:alice->alist');
  const CHILD = adapter.grantId('grant:alist->helper');

  say.title('AgenticDID — Proof of Authority');
  say.tagline('"Prove the mandate, not the man."');

  // ---------------------------------------------------------------- ACT 1 --
  say.act(1, 'The mandate');
  say.narrate('Alice (the PRINCIPAL) creates an agent, Alist, and issues it a');
  say.narrate('scoped grant: spend up to $50, groceries only, expires at epoch 24.');

  adapter.as('alice');
  await adapter.issueGrant(ROOT, adapter.deriveKey('alist'), GROCERIES, 50n, 24n);
  say.ok('Grant issued. On-chain: a grant id, a scope HASH, a limit, an expiry —');
  say.ok('and a key COMMITMENT for the holder. Alice\'s identity: nowhere.');

  say.narrate('Alist buys $30 of groceries. The merchant demands a proof of authority.');
  adapter.as('alist');
  await adapter.assertAuthorized(ROOT, GROCERIES, 30n);
  say.ok('Proof verified. The merchant learned exactly ONE bit: "authorized".');
  say.ok('Not who the principal is. Not the delegation chain. Nothing else.');

  say.narrate('Alist gets greedy and tries to spend $75 (over its $50 mandate)...');
  await say.expectFailure(
    () => adapter.assertAuthorized(ROOT, GROCERIES, 75n),
    'Amount exceeds grant limit'
  );

  say.narrate('Alist tries to buy electronics (out of scope)...');
  await say.expectFailure(
    () => adapter.assertAuthorized(ROOT, adapter.scopeHash('purchase:electronics'), 10n),
    'Out of scope'
  );

  // ---------------------------------------------------------------- ACT 2 --
  say.act(2, 'Attenuation');
  say.narrate('Alist spawns a helper sub-agent for a $10 side-errand.');
  say.narrate('Delegation MUST be narrower: the contract enforces limit and expiry caps.');

  adapter.as('alist');
  await adapter.delegate(ROOT, CHILD, adapter.deriveKey('helper'), GROCERIES, 10n, 24n);
  say.ok('Child grant issued: $10 cap, same scope, same expiry.');

  adapter.as('helper');
  await adapter.assertAuthorized(CHILD, GROCERIES, 8n);
  say.ok('Helper transacts $8. Chain of authority verified — still zero knowledge of Alice.');

  say.narrate('The helper tries to delegate itself a BIGGER grant ($100)...');
  await say.expectFailure(
    () => adapter.delegate(CHILD, adapter.grantId('grant:helper->evil'), adapter.deriveKey('helper'), GROCERIES, 100n, 24n),
    'Child limit exceeds parent'
  );

  say.narrate('A stranger tries to use Alist\'s grant without Alist\'s key...');
  adapter.as('mallory');
  await say.expectFailure(
    () => adapter.assertAuthorized(ROOT, GROCERIES, 5n),
    'Caller does not hold this grant'
  );

  // ---------------------------------------------------------------- ACT 3 --
  say.act(3, 'Cascade revocation');
  say.narrate('Alice changes her mind and revokes the ROOT grant. One action.');

  adapter.as('alice');
  await adapter.revokeGrant(ROOT);
  say.ok('Root grant revoked.');

  say.narrate('Alist tries to transact again...');
  adapter.as('alist');
  await say.expectFailure(
    () => adapter.assertAuthorized(ROOT, GROCERIES, 5n),
    'Grant not active'
  );

  say.narrate('And the helper — whose OWN grant was never individually revoked...');
  adapter.as('helper');
  await say.expectFailure(
    () => adapter.assertAuthorized(CHILD, GROCERIES, 5n),
    'Parent grant revoked'
  );
  say.ok('The entire delegation tree died with the root. Cascade revocation.');

  // --------------------------------------------------------------- CLOSER --
  say.closer([
    'OAuth would have put Alice\'s token in every one of those requests,',
    'made the agents indistinguishable from her, and revoked nothing cleanly.',
    '',
    'AgenticDID: delegation as scoped, attenuable, revocable capability —',
    'verified in zero knowledge on Midnight. The verifier learns one bit.',
  ]);
}
````

## 12.8. realDeal Midnight localnet adapter

**Canonical source path:** `/home/js/DIDzMonolith/AgenticDID/demo-proof-of-authority/realDeal/adapter.js`

**Demo-key note:** Any actor secrets in this file are deterministic demonstration values, not production credentials.

````javascript
// =============================================================================
// realDeal/adapter.js — the LIVE backend adapter.
//
// Same 10-method interface as demoLand/simulator.js, but every call here:
//   1. runs the circuit locally to build a transcript,
//   2. sends it to the PROOF SERVER to generate a real ZK proof,
//   3. balances/signs/submits a real transaction to the local Midnight NODE,
//   4. waits for it to land via the INDEXER.
//
// Actor switching works exactly like a wallet swap: the local_secret_key
// witness reads whichever actor's secret is currently in the box. The funding
// wallet pays Dust fees for everyone; on-chain authority is decided solely by
// the contract's key commitments — which is the whole point of the demo.
// =============================================================================

import crypto from 'node:crypto';
import { CompiledContract } from '@midnight-ntwrk/compact-js';
import { deployContract } from '@midnight-ntwrk/midnight-js-contracts';

import { Contract, pureCircuits } from '../contract/managed-zk/contract/index.js';
import { createWallet, createProviders, syncWallet, GENESIS_SEED, zkConfigPath } from './wallet.js';

function bytes32(label) {
  return new Uint8Array(crypto.createHash('sha256').update(label).digest());
}

export async function makeLocalnetAdapter(say) {
  const secrets = {
    alice:   bytes32('demo:secret:alice'),
    alist:   bytes32('demo:secret:alist'),
    helper:  bytes32('demo:secret:helper'),
    mallory: bytes32('demo:secret:mallory'),
  };

  // The actor box: witnesses read the CURRENT actor's secret from here.
  const actor = { secretKey: secrets.alice };

  const witnesses = {
    local_secret_key: (witnessContext) => [
      witnessContext.privateState,
      actor.secretKey,
    ],
  };

  say.narrate('Connecting to the localnet (node + indexer + proof server)...');
  const walletCtx = await createWallet(GENESIS_SEED);
  await syncWallet(walletCtx, 'funding wallet');
  const providers = await createProviders(walletCtx);

  const compiled = CompiledContract.make('scoped_grant', Contract).pipe(
    CompiledContract.withWitnesses(witnesses),
    CompiledContract.withCompiledFileAssets(zkConfigPath),
  );

  say.narrate('Deploying scoped_grant to the localnet (real ZK deployment)...');
  const deployed = await deployContract(providers, {
    compiledContract: compiled,
    privateStateId: 'agenticdid-poa',
    initialPrivateState: {},
  });
  const address = deployed.deployTxData.public.contractAddress;
  say.ok(`Deployed at ${address}`);

  async function call(name, ...args) {
    const result = await deployed.callTx[name](...args);
    const txId =
      result?.public?.txId ?? result?.public?.transactionHash ?? 'submitted';
    say.narrate(`    ↳ real proof generated + tx landed: ${String(txId).slice(0, 20)}…`);
    return result;
  }

  return {
    as(actorName) {
      actor.secretKey = secrets[actorName];
    },
    deriveKey(actorName) {
      return pureCircuits.derive_public_key(secrets[actorName]);
    },
    scopeHash: (label) => bytes32(`scope:${label}`),
    grantId:   (label) => bytes32(`grant:${label}:${Date.now()}`),

    issueGrant: (id, agentPublicKey, scope, maxAmount, expiry) =>
      call('issue_grant', id, agentPublicKey, scope, maxAmount, expiry),
    delegate: (parentId, childId, subAgentPublicKey, scope, maxAmount, expiry) =>
      call('delegate', parentId, childId, subAgentPublicKey, scope, maxAmount, expiry),
    assertAuthorized: (id, scope, amount) =>
      call('assert_authorized', id, scope, amount),
    revokeGrant: (id) => call('revoke_grant', id),
    advanceEpoch: () => call('advance_epoch'),

    shutdown: () => walletCtx.wallet.stop?.(),
  };
}
````

## 13. Requested response format

Please return:

1. Your overall verdict and strongest product framing.
2. A direct response to each of the fifteen questions.
3. A severity-ranked security review of the source.
4. A minimal architecture and repository tree.
5. A build order for the remaining hackathon time.
6. A demo sequence under three minutes.
7. A cut list.
8. Any claims we must soften or avoid.
9. Any source changes that must happen before we call TaskFence an enforcement boundary.
