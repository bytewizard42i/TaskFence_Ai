# TaskFence Ai Hackathon Evidence

> **Evidence snapshot:** July 20, 2026
> **Category:** Developer Tools
> **Majority-build Codex task:** `019f7566-381c-7341-8419-061c148e5ce5`

[Judge Home](README.md) · [Testing Instructions](TESTING_INSTRUCTIONS.md) · [Threat Model](../THREAT_MODEL.md) · [Documentation](../README.md)

## Project claim

TaskFence is the capability gateway between an Ai agent and tools that can
spend money, contact providers, or change the outside world. The user defines
money, time, scope, counterparty, action, and disclosure limits. The agent may
propose. TaskFence decides. Only an authorized action reaches a provider.

## What was built during the hackathon

The TaskFence repository was created on July 18, 2026. The hackathon work
includes:

- standalone Fence and Action schemas with fail-closed version handling,
- deterministic policy evaluation and stable denial reasons,
- lifecycle, pause, resume, revoke, expiry, and exhaustion behavior,
- direct-child authority attenuation,
- atomic SQLite reservations, settlement, replay resistance, and projection,
- result-disclosure policy and minimized provider output,
- Ed25519 minimal receipt signing and verification through `jose`,
- a Bun HTTP broker and two-tool experimental MCP surface,
- an OpenAI Agents SDK shopping proposal adapter,
- a Stripe sandbox shopping provider with idempotent minimized requests,
- a responsive Next.js authority builder, observer, narration, denial,
  reconsideration presentation, terminal outcome, and receipt experience,
- a 31-state Clara video library with WebM, MP4, and poster proxies,
- Cloudflare Turnstile and origin protections,
- persistent public-demo admission, daily cost, anomaly, and circuit controls,
- a signed alert outbox and private n8n-to-Gmail operator workflow,
- Docker, Hostinger, Cloudflare Tunnel, Vercel, and TaskFence.me delivery,
- adversarial, integration, privacy, reconstruction, web, and security tests,
- judge, architecture, security, business, investor, media, and source records.

## What existed before the hackathon

John's earlier DIDzM work supplied research and design patterns, not a hidden
TaskFence application. The pre-existing foundation includes:

- bounded delegation ideas from `midnight-modules/scoped-grant`,
- identity and proof-of-authority research from AgenticDID,
- lifecycle and selective-disclosure patterns from DIDz,
- provenance and constitutional safeguards from RWAz,
- privacy gateway and reconstructibility ideas from HelixCTW,
- the DemoLand and RealDeal provider-seam paradigm used across DIDzM.

TaskFence converts selected patterns into a new standalone product that runs
without Midnight, HelixCTW, AgenticDID, or another DIDzM service. The detailed
source mapping is preserved in [DIDzM Safeguards Integration](../DIDZM_SAFEGUARDS_INTEGRATION.md)
and the [Source-of-Truth Registry](../source-of-truth/README.md).

## Codex and GPT-5.6 collaboration

John chose the product problem, name, domain, DemoLand and RealDeal paradigm,
standalone boundary, four-task concept, flagship shopping narrative, money and
scope controls, over-ambitious-agent framing, visual system, voice experience,
alert markers, documentation style, and security priorities. He repeatedly
tested desktop and mobile builds and directed changes from the running product.

Codex accelerated research, architecture synthesis, implementation, debugging,
tests, media integration, infrastructure setup, safety controls, deployment,
and documentation. John retained final authority for material product,
architecture, security, service, and design choices. Dated commits and the
majority-build task above preserve the collaboration trail.

GPT-5.6 Sol participates in the live Buy an Item path through the OpenAI Agents
SDK. The broker supplies an exact trusted shopping mission and one
proposal-only function tool, `propose_purchase_action`. The model does not
search the open web, choose an arbitrary product, receive a Stripe client, or
hold a provider credential. The broker rebuilds and evaluates its structured
proposal before any provider request.

## Runtime evidence matrix

| Evidence | Current truth |
| --- | --- |
| TaskFence policy, accounting, lifecycle, and output gate | Real deterministic implementation |
| Buy an Item agent | Real GPT-5.6 Sol proposal through OpenAI Agents SDK |
| Buy an Item provider | Stripe sandbox, no real money |
| Protection-plan containment | Real policy denial; denied branch is not sent to Stripe |
| Allowed-purchase receipt | Real Ed25519 signature using the current process-local demo key |
| Denial proof | Separate structured run evidence outside the signed minimal receipt |
| Event timeline | Narrated projection after the backend returns the completed event array, not a live stream |
| Reconsideration | User-facing explanation after denial; replacement-Fence issuance is not enabled |
| Flight, transfer, and stock | Scripted provider previews |
| Clara video and Ai narration | Presentation layer driven by run evidence |
| Public operator notification panel | Illustrative, it does not expose or query private email records |
| Private n8n email workflow | Real signed deployment with controlled delivery proof |
| AgenticDID, Midnight, Masumi | Future integrations, not current runtime dependencies |

## Automated verification

The July 20 documentation pass ran the repository-wide suite:

```text
135 pass
0 fail
658 expect() calls
24 test files
```

The suite covers enforcement, lifecycle, direct-child attenuation, privacy,
receipt verification, SQLite reconstruction, provider boundaries, Stripe
sandbox contracts, public-demo protection, persistent safety state, alerting,
voice sequencing, event presentation, terminal outcomes, and the flagship
purchase run.

The deterministic suite uses no OpenAI, Stripe, cloud, deployment, or email
credential. Credentialed external checks remain deliberately separate.

## External sandbox proof

- The OpenAI adapter completed isolated credentialed runs through the proposal boundary.
- The Stripe test adapter completed a test-mode PaymentIntent through the TaskFence gateway.
- The combined path produced real OpenAI proposal evidence, real TaskFence policy and ledger evidence, and Stripe sandbox provenance.
- The hosted configuration selects `gpt-5.6-sol` and `stripe-sandbox` without exposing either credential to the browser or model.
- On July 20, 2026, John completed a fresh public success run and a fresh
  controlled-breach run against the final hosted composition. The durable
  admission counter advanced from 3 to 4 for the success run and from 4 to 5
  for the breach run. The broker remained healthy with zero restarts, its
  circuit stayed closed, and no new abuse alert was emitted. John confirmed
  the corresponding on-screen outcomes and signed receipt presentation.

The public `/health` endpoint proves service liveness and public safety state.
It is intentionally provider-neutral and reports `providerProvenance` as
`reported-per-run`; the response and signed receipt identify the adapter used
for a particular execution.

## Delivery evidence

| Surface | Evidence |
| --- | --- |
| Website | [https://taskfence.me](https://taskfence.me) |
| API liveness | [https://api.taskfence.me/health](https://api.taskfence.me/health), liveness only |
| Frontend | Vercel production deployment behind Cloudflare |
| Broker | Non-root read-only Docker service on Hostinger VPS |
| Edge | Cloudflare DNS, proxy, TLS, Tunnel, and Managed Turnstile |
| Operator path | Durable broker outbox, HMAC-signed private n8n webhook, Gmail delivery to the approved operator recipient |
| Provider-neutral broker release | Git commit `fd6a2c7`, Docker image `taskfence-ai-broker:fd6a2c7` |
| Current production UI commit | `b033d9f17e288a0af116649cd128954ed956c140` |
| Current production UI deployment | Vercel `dpl_AZUCMF1NhCAbNgedLE9PTgyPrWNU`, READY at [TaskFence.me](https://taskfence.me) |

## Honest limitations

- Stripe is sandbox-only and cannot move real money.
- Only Buy an Item uses the hosted OpenAI-plus-provider path.
- The other three task cards are scripted provider previews.
- The hosted receipt key is process-local and no durable public key registry is deployed.
- The minimal allowed-purchase receipt does not cryptographically sign the separate denial proof.
- The event timeline is not streamed while the provider call runs.
- Arbitrary-depth delegation and cascade revocation are not current demo claims.
- The MCP preview uses a fixed historical fixture and is experimental, not the recommended judge quickstart.
- No third-party security audit, production certification, customer, revenue, or regulated financial authorization is claimed.

## Submission evidence still owned by John

- Codex `/feedback` result from the majority-build task
- Public YouTube video under three minutes, with audio
- Final Devpost description, category, screenshots, links, and review
- Public repository visibility or private judge invitations
- Third-party asset, music, trademark, and license review
- Exact final commit and deployment identifiers
- Availability monitoring through the end of judging

The [official OpenAI Build Week rules](https://openai.devpost.com/rules) govern
the final submission and override any internal checklist.
