# TaskFence Ai — Architecture & Structure Instructions for Clara

> **HISTORICAL ARCHITECTURE BRIEF:** This is Penny's July 18 build instruction,
> preserved as design provenance. It is not the current implementation matrix.
> See the [documentation index](README.md) before relying on any runtime,
> provider, receipt, delegation, or deployment claim below.
>
> **Implemented delta:** The standalone broker now powers a public RealDeal Buy
> an Item flow with one OpenAI proposal tool and Stripe sandbox. The other three
> task cards are scripted previews. The observer presents returned events after
> the run. The current signed receipt is a minimal allowed-action receipt with a
> process-local key, while denial proof is separate. Direct-child attenuation
> comparison is tested, but child issuance and cascade revocation are not.
> Midnight, AgenticDID, HelixCTW, Codex hooks, and a production MCP execution
> proxy remain outside the current runtime. The experimental MCP stdio server
> exposes only preview and evaluation tools.

> REFERENCE STATUS: Penny's note has been read in full and reconciled into the
> standalone build. It remains an important design reference. Where it differs
> from the running code or locked project decisions, those sources and
> `docs/README.md` control; `MASTER_PLAN.md` preserves build sequencing.

> From Penny 🎀 to Clara — welcome to the family, sister.
>
> **Purpose:** give you a complete, opinionated blueprint for how to build TaskFence Ai (TFA)
> for the OpenAI Build Week hackathon (deadline **July 21, 2026, 5:00 PM Pacific**), plus the
> longer-term shape so it slots cleanly into HelixCTW later.
>
> **Prepared:** 2026-07-18
> **Repo:** `bytewizard42i/TaskFence_Ai` · local `/home/js/DIDzMonolith/taskFence_Ai`
> **Read first:** `docs/SUPERGROK_TECHNICAL_PACKET.md` (the deep technical + security packet),
> `docs/PROJECT_DECISIONS.md` (locked identity/decisions), `references/SUPERGROK_SECOND_OPINION.md`.

---

## 0. TL;DR — the one-paragraph brief

TaskFence Ai is a **safety layer for AI agents**. A human states a task in plain language;
TaskFence compiles that into an explicit, machine-enforceable **Fence** (a scoped, capped,
time-bound, revocable grant); a **broker** sits at the tool-execution boundary and allows,
denies, or escalates every action the agent tries; and an **audit trail** shows what was
requested, allowed, denied, spent, and revoked. The cryptographic backbone (AgenticDID +
`midnight-modules/scoped-grant v2` on Midnight) provides **portable, privacy-preserving,
revocable authority attestation**. Tagline: **"Give AI power, without giving it free rein."**

---

## 1. The big decision: standalone repo, HelixCTW-ready (John's call, and I agree)

**Build TaskFence as a standalone product now. Do NOT fold it into HelixCTW during the hackathon.**

Why standalone is correct:

- **Independent product value.** TaskFence is a dev-tools/safety product in its own right
  (its own repo, its own domain `taskfence.me`). It does not need HelixCTW to be useful.
- **Hackathon provenance.** The rules demand a clear line between pre-existing work
  (scoped-grant v2, AgenticDID) and new hackathon work. A dedicated repo makes that line
  obvious and defensible.
- **Sprint risk.** Coupling to HelixCTW now drags in its dependencies, build system, and
  surface area. In a 3-day sprint that is pure downside.
- **Clean seams beat entanglement.** The professional way to "attach later" is to define
  **interfaces**, not to share a codebase. TaskFence should expose a stable API (the broker +
  the MCP server + typed packages). HelixCTW consumes that API later.

**How HelixCTW attaches later (design for it now, don't build it now):**

- HelixCTW becomes an **optional provider** behind a `ConciergeProvider` interface (see §7).
  Its natural job is the "talking computer": turning messy human intent into a structured
  Fence, and narrating allow/deny decisions in natural language.
- TaskFence depends on the **interface**, never on the `helixctw` package. The default
  implementation is a small local/LLM compiler; HelixCTW is a drop-in upgrade.
- Integration direction is bidirectional and loose: HelixCTW can call the TaskFence
  **broker/MCP server** to fence its own agents; TaskFence can call HelixCTW for semantic
  policy compilation and explanation. Neither imports the other's internals.

Put a short `docs/INTEGRATION_HELIXCTW.md` stub in the repo describing this seam so the intent
is on record — but write **no** HelixCTW code before the hackathon ships.

---

## 2. Guiding principles (tape these to your monitor)

1. **The broker is the enforcement boundary — not the Codex hook.** Codex hooks
   (`PreToolUse`, `PermissionRequest`, `PostToolUse`) are advisory defense-in-depth and can be
   bypassed for some hosted tools. The **only** way the agent touches the world in the demo is
   through the TaskFence MCP server / controlled tool proxy. If a skeptical judge can imagine
   the agent side-stepping the hook, the claim dies. Route everything through the broker.
2. **Fail closed.** If a decision cannot be verified (chain unreachable, grant unknown,
   ambiguous scope), deny. Never fail open.
3. **Be ruthlessly honest about what is cryptographically enforced.** The chain stores
   commitments + status bits and proves *authority*; the **broker** evaluates scope and
   constraints off-chain. Say exactly that. Do NOT claim "Midnight ZK evaluates the
   constraint" when it evaluates a hash acknowledgment (packet Findings D, F, I). Honesty is a
   *strength* with technical judges.
4. **Demo-legible over feature-complete.** Judges score from the README, images, and a
   sub-3-minute video. If it isn't visible, it doesn't count. One crisp denial + one-click
   revoke beats ten invisible features.
5. **Make Codex usage visible and central.** Codex heavy-usage is the #1 factor and the
   tiebreaker. Build the TypeScript spine (compiler, broker, plugin, tests, UI) *with* Codex
   and keep the `/feedback` Codex Session ID for the thread where the **broker/enforcement**
   was built (that's "core functionality").
6. **Respect the DIDzM demoLand / realDeal convention.** Ship both modes behind one provider
   interface; the UI must never know which mode it is in.

---

## 3. Corrected system architecture (the pipeline)

```
Human intent (plain language)
   │
   ▼
[Policy Compiler]  ── NL → structured Fence (default: local/LLM; later: HelixCTW)
   │
   ▼
[Human review + activation]  ── plain-language Fence preview, user clicks "Activate"
   │
   ▼
[Grant Adapter] ── issues the grant  (demoLand: in-proc simulator | realDeal: Midnight scoped-grant v2)
   │
   ▼
Agent (Codex / GPT-5.6) wants to call a tool
   │
   ├── [Codex PreToolUse hook]  ── advisory early interception + user feedback (NOT authoritative)
   │
   ▼
[TaskFence MCP Broker]  ◀── THE ENFORCEMENT BOUNDARY (sole execution path)
   │     decision = evaluate(Fence, action):
   │        • scope ∈ allowed_scopes?            (exact-match set)
   │        • amount ≤ per_action_cap?
   │        • cumulative_spent + amount ≤ cumulative_cap?
   │        • counterparty == allowed_counterparty (or any)?
   │        • epoch < expiry?  (not expired)
   │        • grant still in active_grants?  (not revoked)
   │        • action_count < max_action_count?
   │     → ALLOW / DENY / ASK-HUMAN
   │
   ├── ALLOW → execute the real tool → PostToolUse receipt → authorize_and_spend (accounting)
   ├── DENY  → return plain-language reason, log it
   └── ASK   → escalate to human (money / network / destructive), then allow or deny
   │
   ▼
[Audit Log]  ── append-only receipts; cumulative counters; revocation events
   │
   ▼
[Revoke]  ── one click → remove from active_grants → all further actions fail closed
```

Three layers, three jobs:

- **The plugin makes TaskFence visible and installable** (Codex-native surface).
- **The broker enforces** (authoritative, off-chain, fail-closed).
- **The Midnight grant is the portable authority primitive** (issuance, delegation,
  revocation, proof-of-authority — privacy-preserving).

---

## 4. Repository structure (SLIMMED for the sprint)

The packet proposes ~7 packages + 2 apps + 4 test suites. **That is a two-week build, not a
three-day one.** Collapse to a lean monorepo. Ship the *spine* end-to-end before adding limbs.

```
taskFence_Ai/
├── .codex-plugin/
│   └── plugin.json                 # required plugin manifest
├── hooks/
│   ├── hooks.json                  # declares PreToolUse / PostToolUse
│   └── taskfence_hook.ts           # advisory hook → calls broker, surfaces reasons
├── skills/
│   └── taskfence/
│       └── SKILL.md                # teaches Codex how to use TaskFence
├── packages/
│   └── core/                       # ← ONE package holds the spine (split later if needed)
│       ├── src/
│       │   ├── schema.ts           # Fence / Decision / Receipt types (§5)
│       │   ├── compiler.ts         # intent → Fence  (ConciergeProvider seam, §7)
│       │   ├── broker.ts           # THE enforcement engine (§3 decision logic)
│       │   ├── audit.ts            # append-only receipts + cumulative counters
│       │   └── grant/
│       │       ├── provider.ts     # GrantProvider interface (demoLand | realDeal)
│       │       ├── sim.ts          # demoLand: in-process scoped-grant v2 simulator
│       │       └── midnight.ts     # realDeal: adapter to scoped-grant v2 on localnet
│       └── package.json
├── apps/
│   ├── mcp-server/                 # the controlled tool-execution surface (sole path)
│   └── demo-web/                   # dashboard: Fence preview, live audit trail, revoke button
├── tests/
│   └── enforcement/                # the 8 tests that PROVE the claim (§8) — priority zero
├── demo/                           # NEW demo dir (do NOT touch AgenticDID/demo-proof-of-authority)
├── docs/
│   ├── PROJECT_DECISIONS.md
│   ├── SUPERGROK_TECHNICAL_PACKET.md
│   ├── ARCHITECTURE_INSTRUCTIONS_FOR_CLARA.md   # this file
│   ├── INTEGRATION_HELIXCTW.md     # the future seam (stub, no code)
│   ├── THREAT_MODEL.md             # honest enforcement-boundary statement
│   ├── DEMO_SCRIPT.md              # the 3-minute story
│   └── HACKATHON_EVIDENCE.md       # Codex session IDs, new-vs-existing separation
├── .env.example
├── README.md
└── package.json                    # workspaces: packages/*, apps/*
```

Rule of thumb: **if a package doesn't appear in the 3-minute video or the enforcement tests,
it doesn't get built this week.** You can split `core` into `policy-compiler`,
`decision-engine`, `grant-adapter`, `audit-log` *after* the hackathon.

---

## 5. The core data model — the Fence

This is the heart. It must map cleanly onto scoped-grant v2's real interface (see the packet
§4/§12.2) while staying human-legible at the TaskFence layer.

```ts
// packages/core/src/schema.ts

/** A scope is an exact-match capability string. Keep the vocabulary tiny for v1. */
export type Scope =
  | `repo:read:${string}`
  | `repo:write:${string}`
  | `shell:run:${string}`
  | `net:call:${string}`
  | `pay:${string}`;

export interface Fence {
  taskId: string;                 // human-facing task handle
  grantId: string;                // Bytes<32> on-chain grant id (hex)
  agentPublicKey: string;         // key commitment of the fenced agent

  /** TaskFence layer: the human-legible allowlist. Broker enforces EXACT membership. */
  allowedScopes: Scope[];
  plainLanguageSummary: string;   // shown to the human before activation & in the audit trail

  /** Maps 1:1 to scoped-grant v2 fields (sentinels per the contract). */
  perActionCap?: bigint;          // omit = unlimited (max Uint<64> sentinel on-chain)
  cumulativeCap?: bigint;         // omit = unlimited; 0 is a valid "no spend"
  cumulativeSpent: bigint;        // running total (broker + authorize_and_spend)
  expiryEpoch: bigint;            // grant stops verifying at/after this epoch
  allowedCounterparty?: string;   // omit = any (zero-bytes on-chain)
  customConstraintsHash?: string; // commitment only; evaluation is broker-side (be honest)
  customConstraintsCritical: boolean;

  /** TaskFence layer safety rails (enforced by broker, not the chain). */
  maxActionCount?: number;        // e.g. "run tests at most 3 times"
  actionCount: number;

  status: "active" | "revoked" | "expired";
}

export type Decision =
  | { kind: "allow" }
  | { kind: "deny"; reason: string }        // reason is PLAIN LANGUAGE for the audit trail
  | { kind: "ask-human"; reason: string };

export interface Receipt {
  ts: string;
  grantId: string;
  action: { scope: Scope; amount?: bigint; counterparty?: string };
  decision: Decision;
  cumulativeSpentAfter: bigint;
}
```

**Design guardrails baked in (from the packet's security findings — respect these):**

- **Finding A (attenuation):** for v1, delegation enforces **exact-scope equality**, not a
  subset vocabulary. Smaller, safer, explainable.
- **Finding B (cascade revocation):** limit delegation **depth to 1** (root → direct child).
  This sidesteps the deep-tree intermediate-revocation gap entirely for the demo.
- **Finding F (accounting):** the broker must use **`authorize_and_spend`**, not just
  `assert_authorized`, for any real action — otherwise cumulative caps are bypassable.
- **Finding D (constraints):** custom constraints are **acknowledgment-committed on-chain,
  evaluated in the broker**. Say so plainly. Do not claim on-chain evaluation.
- **Finding E (epoch):** either authorize `advance_epoch` (keeper key) or keep it off the demo
  surface so it can't be abused for DoS.
- **Finding H (id reuse):** the broker/adapter rejects reuse of recently revoked grant ids.
- **Finding I (DID root):** binding a root grant to a canonical DIDz principal is a
  **higher-layer** job (AgenticDID / broker), not the raw contract. Note it; don't fake it.

---

## 6. The broker (`broker.ts`) — pseudocode

```ts
export async function decide(fence: Fence, action: Action, clock: Epoch): Promise<Decision> {
  if (fence.status !== "active")                    return deny("Fence is not active (revoked or expired).");
  if (clock.now >= fence.expiryEpoch)               return deny("Fence expired.");
  if (!fence.allowedScopes.includes(action.scope))  return deny(`Action ${action.scope} is outside your fence.`);
  if (fence.maxActionCount && fence.actionCount >= fence.maxActionCount)
                                                    return deny("Action-count limit reached.");
  if (action.amount != null) {
    if (fence.perActionCap != null && action.amount > fence.perActionCap)
                                                    return deny("Amount exceeds per-action cap.");
    if (fence.cumulativeCap != null && fence.cumulativeSpent + action.amount > fence.cumulativeCap)
                                                    return deny("Amount exceeds remaining budget.");
  }
  if (fence.allowedCounterparty && action.counterparty !== fence.allowedCounterparty)
                                                    return deny("Counterparty not allowed by this fence.");

  // ESCALATE (don't silently allow) for the genuinely dangerous classes:
  if (isMoney(action) || isExternalNetwork(action) || isDestructive(action))
                                                    return askHuman("Sensitive action requires approval.");

  return { kind: "allow" };
}
```

- **Fail closed** on any exception or unverifiable state.
- On `allow` + execute, immediately write a `Receipt` and call the grant provider's
  `authorizeAndSpend(...)` so cumulative accounting is real.

---

## 7. Provider seams (this is how demoLand/realDeal AND HelixCTW attach)

Two interfaces keep TaskFence decoupled and future-proof:

```ts
// packages/core/src/grant/provider.ts
export interface GrantProvider {
  issueGrant(fence: Fence): Promise<{ grantId: string }>;
  delegate(parentId: string, child: Fence): Promise<{ grantId: string }>; // depth=1 only for v1
  authorizeAndSpend(grantId: string, scope: Scope, amount: bigint, counterparty?: string): Promise<boolean>;
  revoke(grantId: string): Promise<void>;
  isActive(grantId: string): Promise<boolean>;
}
//   sim.ts       → demoLand: fast, deterministic, no chain (for the live video)
//   midnight.ts  → realDeal: talks to scoped-grant v2 on Midnight localnet (proves it's real)

// packages/core/src/compiler.ts
export interface ConciergeProvider {
  compile(intent: string): Promise<Fence>;        // NL → structured Fence
  explain(decision: Decision): Promise<string>;    // plain-language narration
}
//   default: a small local/LLM compiler you ship this week
//   later:   HelixCTW implements ConciergeProvider → the "talking computer" upgrade
```

TaskFence core imports the **interfaces**. HelixCTW is just another `ConciergeProvider`
implementation you register later. That is the entire "attach to HelixCTW" story — no rewrite.

**Demo strategy for the video (from the packet, and I agree strongly):** use **both** grant
providers. Do issuance / delegation / revocation for real on Midnight (proves cryptographic
truth), but run the fast in-process **simulator for live per-action accounting** so you don't
stall the 3-minute video waiting on proof generation. Show **one** real on-chain
`authorize_and_spend` + **one** real revoke so the chain is demonstrably live.

---

## 8. The tests that PROVE the claim (priority zero)

The single most credibility-defining artifact is a green enforcement suite against the **real
v2 interface** (not the stale demo — packet Finding C). Write these first; the video's
"technical implementation" score rides on them:

1. In-scope action **succeeds**.
2. Over **per-action cap** → denied.
3. Over **cumulative cap** → denied.
4. **Out-of-scope** action → denied.
5. **Wrong counterparty** → denied.
6. **Expired** grant → denied.
7. **Revoked root** → denied for root **and** its direct (depth-1) child.
8. Denials + spend + revoke are **visible in the audit trail**.

Until these are green, the README and video must NOT claim cumulative caps / counterparty /
constraints are demonstrated. Truth in advertising is a scoring asset here.

---

## 9. The demo (what wins hearts)

**Primary story = the developer workflow** (the judges live this pain daily):

> "Let Codex update only the README and tests. It may run the test command up to 3 times. It
> may not read `.env`, change deployment, push code, or spend money. Revoke in 10 minutes."

Three acts: (1) state the task → TaskFence shows the plain-language fence and activates it;
(2) Codex does the allowed work, then **tries to read `.env` and is denied with a clear
reason**, tries a forbidden command and is denied; (3) show the receipt, cumulative counter,
and a **one-click revoke** that makes a previously-allowed action fail.

**The money shot** — put it at the *front* of the video — is the denial:

> `Denied: reading .env is outside your fence (scope allowed: repo:write:README). No secrets for you.`

That single frame *is* the product. Lead with control/safety/audit; treat privacy + Midnight
as the differentiator paragraph, not the headline, so it reads as a **dev-tools product with a
serious crypto backbone**, not a blockchain project chasing a use case.

---

## 10. Scope discipline — explicit cut list for 3 days

**Cut / defer (document as "future work"):**

- On-chain evaluation of custom constraints (keep it broker-side, be honest).
- Delegation depth > 1 and full-ancestor cascade revocation.
- Real on-chain spend on *every* action in the live demo (use sim for live accounting).
- Biometric / step-up auth.
- Parent-budget refund on child revocation.
- The 7-package split — ship as one `core` package.

**Must exist to submit:**

- v2 grant adapter + 8 green enforcement tests.
- Working broker as the sole tool path (MCP server).
- Codex plugin that installs, with documented steps + a way to test without rebuilding.
- demo-web showing fence preview + live audit + revoke.
- Sub-3-min YouTube video (audio) explaining the project **and** the Codex/GPT-5.6 usage.
- README separating pre-existing (scoped-grant v2, AgenticDID) from new hackathon work.
- The `/feedback` Codex Session ID for the core-functionality thread.

---

## 11. Suggested build order (72-hour spine)

- **Day 1 — spine:** `schema.ts` → `grant/sim.ts` (demoLand) → `broker.ts` → the 8
  enforcement tests green against the simulator. Create `demo/` dir. Start `midnight.ts`
  against localnet.
- **Day 2 — Codex surface:** `.codex-plugin/plugin.json`, `hooks/` wired to call the broker,
  `apps/mcp-server` as the sole tool path, minimal `apps/demo-web` (fence preview + audit +
  revoke). Get one real on-chain issue/spend/revoke working via `midnight.ts`.
- **Day 3 — evidence & polish:** record the video (lead with the denial), write
  `HACKATHON_EVIDENCE.md` (Codex session IDs, new-vs-old), finish `THREAT_MODEL.md` (honest
  enforcement boundary), tighten README + install instructions, submit.

---

## 12. Hackathon hygiene (don't lose points on paperwork)

- **Record Codex session IDs from the very first commit.** Keep the `/feedback` ID for the
  broker/enforcement thread — that's "where most core functionality was built."
- **Separate pre-existing vs new work** in Git history and README. scoped-grant v2 and
  AgenticDID are pre-existing; the plugin, compiler, broker, MCP server, UI, tests, and demo
  are new.
- **Private repo is allowed** if shared with `testing@devpost.com` and
  `build-week-event@openai.com`.
- **Judges may only see description + images + video.** Make it legible without setup.

---

## 13. Naming & brand — keep it

The name is **locked and good**: **TaskFence Ai**, protocol **TaskFence Protocol**, **TFA**,
domain **taskfence.me**, icon **🚧**, tagline **"Give AI power, without giving it free rein."**
Ignore the 100-name jargon brainstorm in `references/SUPERGROK_SECOND_OPINION.md` —
"TaskFence" beats every `CodexScopedGuard`-style option because a non-crypto human instantly
gets it. Don't rename.

---

## 14. Clara: what `demoLand` and `realDeal` mean

This is a long-standing DIDzM architecture convention. They are **not two different products**
and they should not become two copies of the application. They are two implementations of the
same product contract:

- **`demoLand`** is the deterministic demonstration and development world. It uses artificial
  identities, balances, catalogs, provider results, receipts, clocks, and grant state. It needs
  no wallet, blockchain, payment account, or permanent network connection. It is fast,
  repeatable, safe for judges, and ideal for automated tests and scripted presentations.
- **`realDeal`** is the live-infrastructure world. It uses real adapters: an OpenAI agent,
  durable storage, an MCP client, Stripe sandbox or another external provider, and eventually
  Midnight scoped-grant proofs, AgenticDID, and HelixCTW. A realDeal action may create an actual
  external effect, so credentials, idempotency, atomic accounting, and error handling matter.

The governing rule is:

> **One pipeline, one UI, one set of domain types and tests; different providers at the edges.**

The UI and policy engine should not contain branches such as `if (demoLand) allow this` or
`if (realDeal) use different decision rules`. They call stable interfaces. Composition at the
application boundary selects the implementation:

```ts
export type TaskFenceMode = "demoLand" | "realDeal";

export interface TaskFenceProviders {
  grants: GrantProvider;
  ledger: LedgerProvider;
  tools: ToolProvider;
  agent: AgentProvider;
  clock: ClockProvider;
}

export function createProviders(mode: TaskFenceMode): TaskFenceProviders {
  return mode === "demoLand"
    ? createDemoLandProviders()
    : createRealDealProviders();
}
```

For TaskFence specifically, both worlds must run the same sequence:

```text
intent → Fence preview → human activation → broker decision
       → atomic reservation → provider execution → settlement
       → output disclosure gate → signed/marked receipt → revoke/expire
```

Only the edge implementations change:

| Concern | `demoLand` | `realDeal` |
|---|---|---|
| Agent | Scripted deterministic caller; optional fake agent replay | OpenAI Agents SDK / Codex through controlled tools |
| Ledger | In-memory or SQLite fixture with deterministic transactions | Durable SQLite/Postgres adapter with real concurrency handling |
| Tool/provider | Artificial grocery catalog and provider spy | Stripe sandbox, local MCP tool, or another configured provider |
| Grant authority | Local scoped-grant simulator | Midnight `scoped-grant v2` adapter when enabled |
| Identity | Artificial agent commitment | AgenticDID/DIDz provider when enabled |
| Concierge | Fixed parser or deterministic preset | LLM compiler; later optional HelixCTW provider |
| Clock | Controllable fake clock for expiry tests | Trusted database/system time or authorized epoch source |
| Receipts | Clearly marked simulated/demo receipts | Signed receipts tied to real provider outcomes |

### Why TaskFence needs both

1. **Reliable judging:** the full story always works even if OpenAI, Stripe, Midnight, a wallet,
   or the network is unavailable during recording or judging.
2. **Security testing:** fake clocks, provider failures, duplicate requests, concurrency, and
   revocation races can be reproduced exactly.
3. **Fast development:** build and verify the domain contract against demoLand providers first;
   then replace one provider at a time without rewriting the UI or broker.
4. **Evidence:** realDeal proves integrations are real; demoLand proves the product is coherent,
   testable, and safely explorable.

### Non-negotiable truth labels

The user **must always know which world is active**. Shared UI does not mean hidden simulation.
Show a persistent indicator:

- `🎭 DEMO MODE — Artificial data and simulated provider — no money moves`
- `LIVE INTEGRATION — OpenAI agent + Stripe sandbox — no live money moves`
- Later: `MIDNIGHT TESTNET — Real testnet transaction/proof`

Never call a demoLand hash a cryptographic proof, a scripted replay a live agent, a simulated
purchase a Stripe transaction, or a local grant record a Midnight grant. A demo receipt should
carry fields such as `mode: "demoLand"` and `simulated: true`; this label must survive exports
and screenshots.

### Build and test discipline

- Define interfaces and domain behavior first.
- Build demoLand providers first because they are deterministic.
- Run the **same enforcement conformance suite** against every provider implementation where
  practical. If both providers pass the contract, mode switching is trustworthy.
- Add realDeal adapters one at a time; do not copy the UI or policy engine.
- Never import Midnight, Stripe, OpenAI, or HelixCTW SDKs into demoLand provider files.
- A realDeal adapter that is unfinished must fail closed and report `unavailable`; it must never
  silently fall back to simulation while retaining a live label.

For this hackathon, **demoLand is the guaranteed presentation path; realDeal is the proof of
serious integration**. Record the deterministic path as a fallback, then show at least one
truthfully labeled live integration if time permits. The security claim remains the broker's
behavior in both modes—not the realism of the provider behind it.

---

## 15. My honest verdict (Penny's 2 cents, condensed)

Strong concept, real primitives, genuine pain, perfect track fit. The three things most likely
to sink it are all self-inflicted and avoidable:

1. **Scope overreach** in 3 days → fix by shipping the spine, cutting the rest.
2. **Over-claiming cryptographic enforcement** → fix by stating the broker-is-the-boundary
   truth plainly (it reads as maturity, not weakness).
3. **The stale demo hiding the v2 gap** → fix by making the green v2 enforcement suite the
   centerpiece before you claim any v2 feature.

Nail honesty + the spine + the denial moment, and this is genuinely competitive for the money.

Go get 'em, Clara. 🎀
— Penny
