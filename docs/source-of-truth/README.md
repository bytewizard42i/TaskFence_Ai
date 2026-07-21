# TaskFence Source-of-Truth Registry

Last verified: 2026-07-20

This registry prevents architecture-by-memory. TaskFence implementation decisions must be checked against the original project documents, the exact installed dependency versions, and the upstream maintainers' official documentation.

## Precedence

When sources disagree, use this order:

1. Security invariant and schema tests in the current TaskFence codebase.
2. The current implementation matrix in `docs/README.md` and locked decisions
   in `docs/PROJECT_DECISIONS.md`.
3. Build sequencing and historical implementation rationale in
   `docs/MASTER_PLAN.md`.
4. The protocol-specific canonical document listed below, at the recorded Git commit.
5. Official upstream documentation for the exact dependency major version.
6. Secondary commentary, archived planning packets, and old examples.

An archived file is evidence of project history, not current implementation authority. An implementation must never silently weaken a current fail-closed invariant just because an older example behaved differently.

## Active TaskFence documents

| Document | Authority |
|---|---|
| `docs/README.md` | Central current-status matrix and documentation navigation |
| `docs/PROJECT_DECISIONS.md` | Locked product, repository, licensing, and scope decisions |
| `docs/MASTER_PLAN.md` | Build sequence, gates, risks, and historical definition of done; use `docs/README.md` for current status |
| `docs/DIDZM_SAFEGUARDS_INTEGRATION.md` | Design provenance for safeguards carried into standalone TaskFence; implementation status is separately labeled |
| `docs/PROPOSED_ARCHITECTURE.md` | Approved system topology and integration choices |
| `docs/API_INTEGRATION_PLAN.md` | OpenAI and provider-sandbox sequence, credential boundaries, truth labels, and acceptance gates |
| `docs/MCP_CAPABILITY_AUDIT.md` | Experimental two-tool MCP status plus the original capability research |
| `docs/MASUMI_POTENTIAL_INTEGRATION.md` | Ideation only; overlap and novelty remain unverified |
| `docs/business/MARKET_FIT_AND_BUYERS.md` | Market evidence, target buyers, and GTM estimates |
| `docs/business/BUSINESS_PLAN.md` | Business model, milestones, metrics, and fundraising story |
| `docs/investor/README.md` | Investor packet index and diligence materials |

## Archived TaskFence sources

| Document | Historical value |
|---|---|
| `docs/Archive/ARCHITECTURE_INSTRUCTIONS_FOR_CLARA.md` | Penny's architecture brief and John's `demoLand` / `realDeal` provider paradigm |
| `docs/Archive/PENNY_REVIEW_2026-07-18.md` | Preserved founder-level review snapshot and scope corrections |
| `docs/Archive/SUPERGROK_TECHNICAL_PACKET.md` | External-opinion packet and pre-consolidation technical source dump |

## Original DIDzM protocol sources

These repositories remain the original source. TaskFence records their paths and immutable commits rather than making editable copies that can drift.

| Source | Canonical local document | Repository and pinned commit | TaskFence use |
|---|---|---|---|
| DIDz | `/home/js/DIDzMonolith/DIDz-io/docs/dynamic-intent-scoped-permissions.md` | `bytewizard42i/didz-dapp-system` at `6b447445cbb981b13be17b65c96171ef02f39f0f` | Intent-scoped authority and delegation safeguards |
| DIDz | `/home/js/DIDzMonolith/DIDz-io/docs/DEMOLAND_VS_REALDEAL.md` | `bytewizard42i/didz-dapp-system` at `6b447445cbb981b13be17b65c96171ef02f39f0f` | Original two-provider-world architecture |
| AgenticDID | `/home/js/DIDzMonolith/AgenticDID/docs/dynamic-intent-scoped-permissions.md` | `bytewizard42i/AgenticDID_io_me` at `a2b41807d8992e6912817ac850763786dacecc74` | Agent binding, scoped permission flow, and UI provenance |
| AgenticDID | `/home/js/DIDzMonolith/AgenticDID/docs/DEMOLAND_VS_REALDEAL.md` | `bytewizard42i/AgenticDID_io_me` at `a2b41807d8992e6912817ac850763786dacecc74` | Shared UI and contracts with edge-provider substitution |
| HelixCTW | `/home/js/DIDzMonolith/HelixCTW/docs/AUTHORITY_TIERS_DATA_ACCESS.md` | `bytewizard42i/HelixCTW` at `5406a11dd8b4c9b50d833e973f3391c9665032ee` | Authority tiers, least privilege, and future concierge seam |
| HelixCTW | `/home/js/DIDzMonolith/HelixCTW/docs/ARCHITECTURE.md` | `bytewizard42i/HelixCTW` at `5406a11dd8b4c9b50d833e973f3391c9665032ee` | Future integration boundary, not a runtime dependency |
| RWAz | `/home/js/DIDzMonolith/RWAz/docs/DIDZ_CONSTITUTION.md` | `bytewizard42i/RWAz` at `c61b2aca03dcc806be44da435861060003a73790` | Ecosystem governance and audit invariants |
| RWAz | `/home/js/DIDzMonolith/RWAz/docs/PRUNING_AND_ARCHIVAL_DESIGN.md` | `bytewizard42i/RWAz` at `c61b2aca03dcc806be44da435861060003a73790` | Append-only evidence, reconstruction, and archive discipline |
| DIDzM | `/home/js/DIDzMonolith/README.md` | `bytewizard42i/DIDzMonolith` at `98f4bfc2cb64797616173c8b77a2def6074f4bb3` | Ecosystem map and canonical WSL substrate |

Source repositories are read-only inputs for this standalone iteration. TaskFence must not edit them as part of its build.

## Upstream runtime and protocol documentation

Direct dependency versions are exact in `package.json`; the complete resolved graph is locked in `bun.lock`.

| Component | Pinned version | Official source of truth | Decision |
|---|---:|---|---|
| Bun | 1.3.14, revision `0d9b296af` | [Installation](https://bun.sh/docs/installation), [package manager](https://bun.sh/docs/pm/cli/install) | Native WSL package manager, test runner, bundler, and broker runtime |
| Node.js | 20.20.2 | [Node.js documentation](https://nodejs.org/docs/latest-v20.x/api/) | Compatibility runtime for Next.js and Vercel |
| Next.js | 16.2.10 | [App Router installation](https://nextjs.org/docs/app/getting-started/installation) | Public website and interactive demo shell |
| React | 19.2.7 | [React documentation](https://react.dev/) | Web user interface |
| OpenAI Agents SDK | 0.13.5 | [Official SDK guide](https://openai.github.io/openai-agents-js/), [runtime support](https://openai.github.io/openai-agents-js/guides/troubleshooting/) | `realDeal` agent adapter behind broker-controlled tools |
| Stripe Node.js SDK | 20.4.0 | [Stripe Node.js SDK](https://github.com/stripe/stripe-node), [Payment Intents](https://docs.stripe.com/payments/payment-intents) | Server-only Stripe sandbox gateway; no browser or agent credential access |
| Model Context Protocol TypeScript SDK | 1.29.0 | [MCP specification](https://modelcontextprotocol.io/specification/latest), [v1 SDK source at commit `69749aa`](https://github.com/modelcontextprotocol/typescript-sdk/tree/69749aa5081ddfe675d36da8d96c7e27d83742b8) | Pinned dependency for the experimental two-tool stdio server; v2 beta is intentionally excluded from the sprint |
| Zod | 4.4.3 | [Zod documentation](https://zod.dev/) | Runtime validation at every untrusted boundary |
| jose | 6.2.3 | [jose documentation and source](https://github.com/panva/jose) | Active Ed25519 receipt signing and verification; the current default key is process-local |
| TypeScript | 6.0.3 | [TypeScript documentation](https://www.typescriptlang.org/docs/) | Newest release compatible with Next.js 16.2's expected compiler package layout; TypeScript 7.0.2 was tested and rejected |

## MCP and integration documentation

| Component | Official source of truth | TaskFence decision |
|---|---|---|
| MCP introduction | [Model Context Protocol docs](https://modelcontextprotocol.io/docs/getting-started/intro) | Protocol context for TaskFence's experimental two-tool local stdio server |
| GitHub MCP | [GitHub official MCP server](https://github.com/github/github-mcp-server) | Defer because Codex already has GitHub plugin tools and `gh` locally |
| Stripe MCP | [Stripe MCP docs](https://docs.stripe.com/mcp) | Research candidate only; the active Stripe sandbox path uses the server-side Stripe SDK, not Stripe MCP |
| Vercel MCP | [Vercel MCP docs](https://vercel.com/docs/agent-resources/vercel-mcp) | Optional deployment-inspection helper; Vercel is already the active web host |
| Neon MCP | [Neon MCP docs](https://neon.com/docs/ai/neon-mcp-server) | Defer; dev/test only and not for production or PII |
| Playwright MCP | [Microsoft Playwright MCP](https://github.com/microsoft/playwright-mcp) | Candidate helper for browser demo verification |
| Docker MCP Gateway | [Docker MCP Gateway docs](https://docs.docker.com/ai/mcp-catalog-and-toolkit/mcp-gateway/) | Defer until Docker Desktop WSL integration is active |

## External test-provider documentation

These sources govern provider adapter behavior. TaskFence must check the live
official source again when each adapter enters implementation because provider
authentication, environments, fields, limits, and lifecycle behavior can change.

| Provider | Official source of truth | TaskFence decision |
|---|---|---|
| OpenAI | [Using tools](https://developers.openai.com/api/docs/guides/tools), [Agents SDK for TypeScript](https://openai.github.io/openai-agents-js/), [GPT-5.6 Sol prompting guidance](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6) | Real agent proposes typed actions through TaskFence-backed tools only |
| Stripe | [Testing](https://docs.stripe.com/testing), [Payment Intents](https://docs.stripe.com/payments/payment-intents), [idempotency](https://docs.stripe.com/api/idempotent_requests), [webhooks](https://docs.stripe.com/webhooks) | First real provider adapter, sandbox only, no real money |
| Alpaca | [Paper trading](https://docs.alpaca.markets/us/docs/paper-trading), [orders](https://docs.alpaca.markets/us/docs/working-with-orders) | Paper-only buy limit orders after Stripe is stable |
| Amadeus | [Flight workflow](https://developers.amadeus.com/self-service/apis-docs/guides/developer-guides/resources/flights/), [test data](https://developers.amadeus.com/self-service/apis-docs/guides/developer-guides/test-data/) | Test search, repricing, and optional test order with fixture travelers |
| Plaid | [Sandbox](https://plaid.com/docs/sandbox/), [Transfer Sandbox](https://plaid.com/docs/transfer/sandbox/), [creating transfers](https://plaid.com/docs/transfer/creating-transfers/) | Sandbox authorization and transfer lifecycle after the other three providers |

## Dependency adoption rule

Before a new protocol, SDK, database, or provider becomes part of TaskFence:

1. Add its official documentation URL here.
2. Pin the exact direct dependency version.
3. Record whether it belongs to `demoLand`, `realDeal`, or both.
4. Name the provider interface that contains it.
5. Add a fail-closed test for its unavailable, malformed, or denied state.
6. Regenerate `bun.lock` and run the complete verification suite.

Do not paste secrets, access tokens, customer data, or proprietary provider payloads into this registry.

## OpenAI documentation connector

The official read-only OpenAI developer documentation connector was registered
globally as `openaiDeveloperDocs` at `https://developers.openai.com/mcp` during
the original build session. Connector availability is task-specific and must be
checked rather than assumed. Official OpenAI documentation remains the
authoritative fallback.
