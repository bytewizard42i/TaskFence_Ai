# TaskFence Ai MCP Capability Audit

> Status: RESEARCH RECORD WITH AN EXPERIMENTAL TWO-TOOL IMPLEMENTATION
>
> Original research date: 2026-07-18
>
> Implementation truth refreshed: 2026-07-20
>
> Scope: useful MCP servers and connector patterns for building, testing, and demonstrating TaskFence Ai.

Current cross-document status is centralized in the
[documentation index](README.md). Recommendations below preserve the original
research context; they are not all installed or implemented capabilities.

## Current TaskFence MCP truth

The repository contains one experimental stdio MCP server at
[`apps/broker/src/mcp.ts`](../apps/broker/src/mcp.ts). It exposes exactly two
tools:

| Implemented tool | Current behavior | Important limitation |
| --- | --- | --- |
| `taskfence_preview_shopping_fence` | Returns a deterministic DemoLand shopping Fence and creates no external effect | Uses a fixed July 18, 2026 clock fixture, so the returned Fence is an illustrative expired preview rather than reusable live authority |
| `taskfence_decide` | Validates and evaluates a supplied Fence and Action Envelope through the deterministic core | Evaluation only; it does not reserve authority, execute a provider, persist a session, revoke a Fence, or issue a receipt |

This MCP surface is not the provider path used by the public website. The live
shopping experience calls the protected HTTP broker, where one OpenAI proposal
tool feeds the full validation, reservation, Stripe sandbox, output-gating, and
receipt sequence. No installable Codex hook or production MCP execution proxy
is claimed yet.

## Original executive recommendation

TaskFence should use MCP in two ways:

1. As a product surface: TaskFence exposes its own MCP server so Codex, OpenAI agents, and other agent hosts can request a Fence decision before executing consequential tools.
2. As a build accelerator: selected MCP servers help inspect deployment state, run browser tests, query docs, and exercise sandbox providers.

The safest near-term bundle is:

| Priority | MCP capability | Why it helps TFA | Decision |
| --- | --- | --- | --- |
| 1 | TaskFence MCP server | Lets compatible agents ask `taskfence_decide` and `taskfence_preview_*` before a tool call. | Build now |
| 1 | OpenAI docs MCP | Keeps OpenAI Agents SDK and API usage aligned with current official docs. | Registered locally |
| 1 | Vercel MCP or Vercel connector | Inspect deployments, domains, env shape, and logs once John links the project. | Use when provisioning begins |
| 1 | Playwright MCP | Judge-facing browser validation, screenshots, interaction checks, and demo confidence. | Add for UI verification |
| 2 | Stripe MCP | Speeds sandbox integration without moving live money. | Add during payment phase |
| 2 | Docker MCP Gateway | Curated MCP catalog and isolated server execution when Docker Desktop WSL integration is enabled. | Defer until Docker is on |
| 2 | GitHub MCP | Useful in generic environments, but current Codex already has GitHub plugin tools and `gh`. | Defer to avoid duplicate authority |
| 3 | Neon MCP | Helpful for demo database setup, but Neon warns to use it only for dev/test and not with production data. | Defer until cloud persistence |
| 3 | Sentry MCP | Useful once the public demo has error monitoring and release tracking. | Defer until observability |

## 2026-07-18 local tooling snapshot

`codex mcp list` shows:

- `midnight_manual`
- `midnight_mcp`
- `node_repl`
- `sites-design-picker`
- `openaiDeveloperDocs`

Local MCP-relevant material also exists under DIDzM, including `MCP_TOOLBOX.md`, Midnight MCP tooling, and AgenticDID MCP client patterns. Docker MCP files exist on the Windows side, but native WSL currently cannot use Docker Desktop until its WSL integration is running.

## Product MCP shape: implemented versus proposed

The TaskFence server should stay small and opinionated:

| Tool | Purpose | Required behavior |
| --- | --- | --- |
| `taskfence_preview_shopping_fence` | Creates a fixed-time DemoLand Fence preview. | **Experimental implementation; no external effects** |
| `taskfence_decide` | Evaluates a candidate action envelope against a supplied Fence. | **Experimental implementation; evaluation only** |
| `taskfence_revoke` | Would revoke a persisted Fence and cause the next action to deny. | **Proposed, not implemented** |
| `taskfence_receipt_verify` | Would verify a receipt hash and signature. | **Proposed, not implemented** |
| `taskfence_create_child_fence` | Would expose the tested direct-child attenuation rule. | **Proposed, not implemented; arbitrary-depth delegation is out of scope** |

MCP is a transport, not the authority itself. The broker and core evaluator remain the enforcement boundary.

## External source notes

- Model Context Protocol introduction: https://modelcontextprotocol.io/docs/getting-started/intro
- GitHub official MCP server: https://github.com/github/github-mcp-server
- Stripe MCP server: https://docs.stripe.com/mcp
- Vercel MCP server: https://vercel.com/docs/agent-resources/vercel-mcp
- Neon MCP server: https://neon.com/docs/ai/neon-mcp-server
- Playwright MCP server: https://github.com/microsoft/playwright-mcp
- Docker MCP Gateway: https://docs.docker.com/ai/mcp-catalog-and-toolkit/mcp-gateway/

## Guardrails for MCP use

1. Never give a broad MCP server unrestricted production credentials during the hackathon.
2. Prefer read-only or sandbox tokens while the demo is public.
3. Treat MCP tool output as untrusted input unless a provider adapter verifies it.
4. Keep the TaskFence MCP server deterministic where possible.
5. Put externally effective MCP servers behind TaskFence in RealDeal mode.
6. Keep DemoLand providers simulated and visibly labeled.
7. Record which MCPs were used in the README before public release.

## Original recommended build order

1. Keep the existing TaskFence MCP stdio server green with tests and examples.
2. Add Playwright verification for the web demo once the UI becomes interactive.
3. Link Vercel only when John is ready to provision the project.
4. Add Stripe MCP and Stripe sandbox only after the core local shopping demo is stable.
5. Add Docker MCP Gateway only after Docker Desktop WSL integration is enabled.
6. Add Neon only when persistence stops being local or file-backed.
