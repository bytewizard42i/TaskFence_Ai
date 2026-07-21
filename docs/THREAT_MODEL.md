# TaskFence Ai Threat Model

> **Status:** Active hackathon security record
> **Last verified:** July 20, 2026
> **Scope:** Public Buy an Item path, standalone broker, Stripe sandbox adapter,
> browser experience, evidence pipeline, and operator-alert path

[Documentation Home](README.md) · [Live Demo](https://taskfence.me) · [Judge Guide](dear-judges/README.md) · [Architecture](PROPOSED_ARCHITECTURE.md) · [Control Explainer](HOW_DO_WE_CONTROL_THE_AI.md)

## Security claim

TaskFence does not claim that an Ai model will always make a good decision. It
claims that a consequential provider action using the supported gateway cannot
execute unless its normalized form fits inside an active user-approved Fence,
the required capacity is reserved, and the provider adapter receives the
broker-minimized request.

The model is treated as a potentially mistaken or adversarial proposer, never
as the authority source.

## Current trust boundaries

```text
UNTRUSTED OR PARTIALLY TRUSTED                TRUSTED ENFORCEMENT

browser input ----\
model proposal ----> request parser -> TaskFence broker -> provider adapter
provider response -/                        |                    |
                                             v                    v
                                      SQLite authority      Stripe sandbox
                                      and safety state      (test evidence)
                                             |
                                             v
                                      signed reduced receipt

public presentation <---- reduced events and disclosure-gated output
operator email       <---- signed alert outbox -> private n8n workflow
```

The browser, model, and provider response are inputs to verify. The broker,
server-held configuration, authoritative ledger, and policy code form the
enforcement boundary. The public Clara video, narration, and operator-email
panel explain evidence but do not create it.

## Protected assets

- Integrity of the user's Fence and lifecycle state
- Per-action and cumulative spending authority
- Provider credentials and operator secrets
- Idempotency and replay state
- Provider-call evidence, decisions, and signed receipts
- Output-disclosure limits and private provider fields
- Public-demo safety budget and circuit state
- Alert authenticity and minimal operator notifications
- Availability of the free judge experience

## Threats and controls

| Threat or failure | Current mitigation | Evidence status |
| --- | --- | --- |
| Prompt injection or an over-helpful model proposes extra work | The model receives proposal-only tools. The broker rebuilds trusted context and applies deterministic policy before execution | Implemented and tested |
| Browser modifies a budget, provider, resource, or identity outside the prescribed contract | Strict schemas, server-resolved task definitions, bounded request bodies, and fail-closed parsing prevent open-ended capability selection | Implemented and tested |
| Agent accesses Stripe directly | Stripe client and test credential exist only in the broker. No provider client is exposed to the model | Implemented |
| Denied action still reaches the provider | Provider execution follows authorization and reservation. Integration tests prove the denied protection-plan branch has no provider call | Implemented and tested |
| Two concurrent actions overspend one Fence | SQLite reservations are atomic and occur before provider execution | Implemented and tested |
| Request is replayed or retried twice | Context nonces and idempotency keys bind repeated proposals and provider requests | Implemented and tested |
| Provider result reveals unauthorized data | Result policy checks fields, classifications, record counts, and sanitized byte limits before returning data | Implemented and tested |
| Provider returns evidence inconsistent with the approved action | The adapter verifies expected amount and provenance, then fails closed on a mismatch | Implemented and tested |
| Receipt is changed after issuance | The minimal allowed-purchase receipt is signed with Ed25519 through `jose`; verification rejects altered content. Library tests also cover an ordered chain, while the hosted demo does not claim durable cross-run linkage | Implemented and tested with the stated hosted limitation |
| Child authority expands its parent | Direct-child attenuation checks scope, money, time, action count, approval, disclosure, parent identity, and depth | Implemented at depth one |
| Bots or visitors exhaust paid API capacity | Managed Turnstile, origin allowlist, bounded body size, per-client window, concurrency ceiling, daily budget, and persistent circuit breaker | Implemented and tested |
| Safety database is lost or unavailable | Public provider runs fail closed and emit a reduced security event | Implemented and tested |
| Alert webhook is spoofed or changed | Broker-to-n8n messages use an HMAC signature and reduced approved fields; invalid signatures are rejected | Implemented and deployment-tested |
| Email delivery fails | Containment happens before email. The durable outbox retains responsibility until acknowledged | Implemented and deployment-tested |
| Presentation implies more than evidence proves | UI truth labels separate real policy, sandbox, scripted preview, illustrative readout, and presentation-only media | Implemented; final visual audit remains |

## Abuse and cost containment

The public sandbox intentionally prefers loss of availability over accidental
authorization or unbounded cost. A malicious visitor may cause a request to be
rejected or the public circuit to open, but opening that circuit prevents new
provider calls. It does not widen authority.

Verified-audience markers at 20, 100, 500, and 1,000 approximate visitor
buckets notify the operator without automatically treating normal growth as an
attack. Rate, concurrency, body-size, origin, budget, and storage anomalies can
trigger stronger containment and recommended operator actions.

## Residual risks and explicit non-claims

- **No compromised-host guarantee.** An attacker controlling the broker host or
  deployment credentials may bypass application controls. Host hardening,
  secret rotation, and infrastructure access review remain operator duties.
- **No general internet capability firewall.** TaskFence controls tools and
  provider adapters placed behind its gateway. An unrelated direct tool path is
  outside this guarantee.
- **No arbitrary-depth delegation claim.** Direct-child attenuation is tested.
  General descendant cascade revocation remains protocol roadmap work.
- **Demo signing key is process-local.** The current receipt signer proves
  tamper detection during the running demo. Production needs durable protected
  key management, rotation, and public key discovery.
- **External APIs can fail or change.** OpenAI, Stripe, Cloudflare, Vercel,
  Hostinger, n8n, Gmail, and DNS availability remain outside TaskFence control.
  The broker must fail closed when required evidence is unavailable.
- **IP-based attribution is approximate.** Shared networks and privacy tools can
  merge or rotate client buckets. Turnstile and global ceilings provide
  additional layers.
- **No production certification or third-party audit.** This is a hackathon
  release candidate with strong automated evidence, not a certified financial
  control or independently audited security product.
- **No real payment authorization.** Stripe runs in test mode. TaskFence does
  not move real money in this release.
- **Identity is optional and separate.** AgenticDID is a future adapter, not a
  current dependency or identity guarantee.

## Known observability limitation

The current `/health` endpoint is a liveness check only. Its coarse `mode` field
is still hardcoded to the legacy DemoLand label and does not identify the
configured shopping provider. RealDeal evidence must come from the selected
runtime configuration, provider provenance in the run, and verified receipt,
not from that health field. Correcting the endpoint is tracked separately so a
documentation rewrite does not silently change runtime behavior.

## Release review

Before submission or a public production claim:

1. Run typecheck, all tests, and the full build from a clean install.
2. Complete a fresh-browser success run and controlled breach run.
3. Confirm the denied action has no Stripe sandbox execution evidence.
4. Verify the signed receipt and output-disclosure result.
5. Inspect the safety status, alert outbox, and public circuit.
6. Review secrets, operator access, dependencies, media rights, and license notices.
7. Record the exact frontend commit, broker image or commit, and deployment IDs.
