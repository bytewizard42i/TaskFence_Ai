# TaskFence Ai Hackathon Punch List

> Internal execution checklist and current single-page status report.
>
> Audit snapshot refreshed: July 20, 2026
>
> Submission deadline: July 21, 2026 at 5:00 PM Pacific / 8:00 PM Eastern
>
> The official rules page is the authority for the live countdown. This file
> deliberately avoids a drifting hours-remaining estimate.

## July 19 interaction milestone

- [x] John confirmed that the latest TaskFence Ai production interaction is
  working after live browser testing.
- [x] Clara's welcome presentation and Ai narration now complete together
  without overlapping the execution timeline narration.
- [x] The **New task** control at the bottom of the completed run now resets the
  browser presentation, restores the configuration screen, and smoothly
  returns the user to Step 01. A new submission receives a fresh Fence; the
  button does not claim to revoke the prior Fence at the broker.
- [x] The public frontend is connected to `https://api.taskfence.me` through
  Cloudflare. Buy an Item selects the hosted OpenAI Agents SDK and Stripe
  sandbox composition. The other three tasks remain scripted provider previews.

In plain English: a user can complete a run, understand the result, press
**New task**, and immediately arrive back at the task choices without manually
scrolling through the page.

## Executive verdict

TaskFence Ai is no longer an idea or a cosmetic prototype. The repository now
contains a working enforcement kernel, atomic SQLite authority ledger, a signed
minimal purchase receipt, output filtering, replay resistance, a real OpenAI Agents SDK adapter,
a Stripe sandbox adapter, a Bun broker, an MCP entry point, a cinematic Next.js
interface, a secured private Hostinger runtime, and 135 passing tests with 658
assertions.

The project is technically strong enough to compete for the **Developer Tools**
track. The winning story is clear: an agent may reason freely, but it cannot
create authority, exceed the user's Fence, or call a provider after TaskFence
denies the action.

The technical flagship is deployed, but the entry is **not submission-ready
yet**. The remaining critical work is the final documentation and rights audit,
demonstration video, `/feedback` result,
repository access, and Devpost submission review.

My candid status rating:

| Area | Status | Assessment |
| --- | --- | --- |
| Product idea and differentiation | Strong | A clear, memorable capability-control layer for consequential Ai actions |
| Protocol and enforcement kernel | Strong | Real deterministic evaluation, atomic reservations, lifecycle controls, receipts, attenuation, output gating, and reconstruction |
| Local end-to-end proof | Strong | Deterministic suite and isolated credentialed OpenAI-plus-Stripe proof are documented |
| Product design | Strong but unfinished | The interface is distinctive, the welcome and timeline narration are synchronized, and every run ends with an unmistakable outcome; the final demonstration recording still needs polish |
| Public judge experience | RealDeal shopping live | TaskFence.me reaches the secured Hostinger broker through Cloudflare; three non-shopping tasks remain scripted previews |
| Submission package | In progress | Judge instructions, evidence, threat model, and notices exist; video, `/feedback`, access sharing, final audit, and form review remain |

The correct strategy is to finish one flawless flagship shopping story. Do not
spend the remaining time adding more providers unless every P0 item below is
green.

## Verified current state

### Repository and build

- [x] Canonical repository is `/home/js/DIDzMonolith/taskFence_Ai`.
- [x] Private remote is `bytewizard42i/TaskFence_Ai`.
- [x] The current release is recorded in Git history and verified through the
  production deployment history after each push.
- [x] Local branch and remote branch matched at the start of this audit.
- [x] Apache License 2.0 exists in `LICENSE`.
- [x] `bun install --frozen-lockfile` succeeds.
- [x] TypeScript checks succeed for core, broker, and web workspaces.
- [x] Production builds succeed for core, broker, and web workspaces.
- [x] All 135 tests pass with 658 assertions across 24 test files.
- [x] No live credentials are tracked; local environment files remain ignored.

### Protocol and broker

- [x] Versioned Fence and Action Envelope schemas fail closed.
- [x] Deterministic policy evaluation enforces scope, money, recipient, expiry,
  action count, approval, and custom constraints.
- [x] SQLite authority reservation is atomic under concurrent requests.
- [x] Replay and idempotency controls prevent duplicate external effects.
- [x] Pause, resume, revoke, expiry, exhaustion, and terminal lifecycle rules are
  tested.
- [x] Direct child authority can narrow but cannot broaden its parent.
- [x] Provider output passes a disclosure gate before returning to the agent.
- [x] The minimal allowed-purchase receipt signs and verifies with Ed25519 and
  exposes tampering. Library tests cover ordered chains, while the hosted demo
  does not claim durable cross-run linkage.
- [x] Ledger state can be reconstructed from authoritative events.
- [x] The agent receives proposal-only tools and no provider credential.
- [x] The Stripe adapter rejects live keys and accepts only explicit sandbox
  configuration.
- [x] The denied test action is proved not to have reached the provider.

### Historical credential-free smoke evidence

The production builds were started locally with credentials disabled, the
deterministic agent selected, and the simulated shopping provider selected.

| Boundary | Result |
| --- | --- |
| Web application | HTTP 200 |
| Bun broker health | HTTP 200 |
| Purchase run status | `completed` |
| Agent evidence | `deterministic-fixture` |
| Authorized action | `allow` |
| Controlled test breach | `deny` |
| Provider execution count | `1` |
| Denied action reached provider | `false` |
| Signed receipt verified | `true` |
| Public run events returned | `9` |

This smoke snapshot remains useful as deterministic fallback evidence. Separate
credentialed checks have since proved the OpenAI adapter, Stripe sandbox
adapter, and combined hosted composition. Fresh public success and controlled
breach runs were completed on July 20 before the final recording.

### Public deployment

- [x] `https://taskfence.me` and `https://www.taskfence.me` resolve through
  Cloudflare to Vercel and return HTTP 200.
- [x] Cloudflare is authoritative for TaskFence.me with the reviewed Vercel and
  DMARC records preserved, free proxy protection active, and DNSSEC left off
  until it can be deliberately enabled through Cloudflare.
- [x] The production Managed Turnstile widget authorizes only `taskfence.me`
  and `www.taskfence.me`; its public site key is stored in Vercel Production.
- [x] The Vercel project recognizes both custom domains.
- [x] A secured Ubuntu 24.04 Hostinger VPS is running key-only SSH, UFW,
  fail2ban, automatic security updates, Docker, and Compose.
- [x] The non-root broker container is healthy on host loopback only, with a
  read-only root filesystem and all capabilities removed. Provider credentials
  are excluded from the image and confined to its owner-only environment file.
- [x] The deterministic container smoke test allows the bounded action, denies
  the deliberate overreach before provider access, and verifies the receipt.
- [x] The production frontend is reproducibly tied to clean pushed commit
  `b033d9f`; the broker runs clean pushed commit `fd6a2c7`, with the outbound
  Tunnel and alerting services preserved during the broker-only release.
- [x] The latest neon shield, instruction banners, movable Clara companion,
  controlled breach toggle, and recent interaction work are verified in
  production.
- [x] The public browser can reach the hosted TaskFence broker through
  `https://api.taskfence.me`; the broker remains bound to VPS loopback and the
  private Compose network.
- [x] Privacy-preserving audience milestones for 20, 100, 500, and 1,000
  Turnstile-verified client buckets are deployed and verified through the live
  n8n email path without retaining raw client addresses.
- [x] A hosted isolated run records real OpenAI and Stripe sandbox provenance.
- [x] Fresh public success and controlled-breach runs were completed against
  the final release. The durable admission counter advanced from 3 to 5 across
  the two runs, the broker remained healthy with zero restarts, and the safety
  circuit stayed closed.

Current production deployment `dpl_AZUCMF1NhCAbNgedLE9PTgyPrWNU` was built from
clean pushed commit `b033d9f` and aliased to `https://taskfence.me`. Both the apex and
`www` sites return HTTP 200, and their production bundles contain the hosted
broker URL, Turnstile loader, and exact `taskfence-demo-run` action. The private
broker runs image `taskfence-ai-broker:fd6a2c7` with zero restarts. Cloudflare
reports Tunnel `31efbb41-836e-4d4f-9a6e-d304492ea30a` healthy, and
`https://api.taskfence.me/health` returns HTTP 200. A live invalid-token request
returned `TURNSTILE_VERIFICATION_FAILED` before admission, leaving the daily
counter unchanged and the circuit breaker closed. Server-only OpenAI and Stripe
sandbox credentials are now installed in the protected runtime. A hosted
isolated RealDeal audit proved the real GPT-5.6 proposal, one Stripe sandbox
execution, the controlled overreach denial before provider access, and the
verified signed minimal purchase receipt and separate denial proof. The July 20
fresh-browser success and controlled-breach runs satisfied the final public
RealDeal acceptance gate before recording.

## Primary Codex build evidence

| Field | Value |
| --- | --- |
| Codex task identifier | `019f7566-381c-7341-8419-061c148e5ce5` |
| Codex project folder | `/mnt/c/Users/js/Documents/OpenAi-Hackathon` |
| Canonical code repository | `/home/js/DIDzMonolith/taskFence_Ai` |
| Majority-build task | Yes, this task contains the product selection, architecture, protocol implementation, interface development, media integration, testing, and deployment work |
| Judge index | [`docs/dear-judges/README.md`](dear-judges/README.md) |

Before submission, run `/feedback` in this Codex task and compare its returned
Session ID with the task identifier above. If Codex returns a distinct feedback
identifier, record both and use the `/feedback` value in the submission form.

## P0: Must finish to submit a credible winning entry

Complete these in order. A later item must not distract from an earlier red
item.

### P0.1 Lock the category and one-sentence claim

- [x] Recommended category: **Developer Tools**.
- [x] Lock the submission sentence:
  **TaskFence is a capability gateway that lets Ai agents act, but only inside
  user-approved limits for money, time, scope, recipients, tools, and data.**
- [x] Keep the consumer shopping story as the demonstration, while presenting
  the product itself as reusable agent-security infrastructure.
- [ ] Decide whether John enters as an individual or as the authorized
  representative of EnterpriseZK Labs.

Acceptance gate: every page, narration line, screenshot, and video beat supports
the same claim.

### P0.2 Connect the public website to the real gateway

- [x] Choose and document the production broker runtime: Bun in a hardened
  Docker container on the Hostinger VPS, connected privately to Vercel through
  a protected HTTPS tunnel.
- [x] Deploy the existing Bun broker as a long-lived private service, preserve
  the SQLite lifecycle semantics, and keep Vercel as the public Next.js
  frontend.
- [x] Add the protected HTTPS tunnel and Turnstile edge control before describing the
  private broker as a public HTTPS service.
  - [x] Implement fail-closed server-side Turnstile Siteverify validation for
    the explicit TaskFence hostname allowlist and `taskfence-demo-run` action.
  - [x] Add the hosted browser widget boundary and single-use token handoff.
  - [x] Create the Managed TaskFence Turnstile widget for the apex and `www`
    hostnames and set its public site key in Vercel Production.
  - [x] Install the Turnstile secret only on the private broker and prove that
    failed or wrong-host tokens cannot consume the provider budget.
  - [x] Add `taskfence.me` to Cloudflare, preserve the existing Vercel DNS
    records, and deliberately change GoDaddy nameservers after review.
  - [x] Create the outbound-only VPS tunnel and publish only the broker API
    hostname through it.
- [x] Restrict the production public route to the explicit apex and `www`
  browser-origin allowlist and reject absent or unlisted origins.
- [x] Set `NEXT_PUBLIC_TASKFENCE_BROKER_URL` to
  `https://api.taskfence.me` in Vercel Production.
- [x] Store OpenAI and Stripe sandbox credentials only in protected server-side
  environment settings.
- [x] Force `TASKFENCE_SHOPPING_PROVIDER=stripe-sandbox` only in the controlled
  RealDeal demonstration environment.
- [x] Retain the existing hard rejection of live Stripe keys.
- [x] Add request throttling, a persistent total demonstration budget, fixed task presets,
  strict payload limits, timeouts, and an emergency disable switch.
- [x] Add reduced security-event pub-sub, a durable alert outbox, repeated
  anomaly detection, and a persistent automatic circuit breaker.
- [x] Connect the signed security-alert webhook to a private n8n email workflow
  and verify email delivery end to end.
  - [x] Deploy pinned n8n 2.30.5 beside the broker on the private Docker
    network, with its editor bound only to VPS localhost.
  - [x] Import the inactive TaskFence workflow that verifies the byte-exact
    HMAC body and validates the reduced disclosure shape.
  - [x] Attach and authorize John's Gmail OAuth credential with only the
    compose-and-send permission selected.
  - [x] Activate the workflow, prove explicit HTTP 401 invalid-signature
    rejection, and deliver a controlled valid alert to the approved Proton
    recipient.
  - [x] Replace the disproven n8n static-data deduplication claim with the
    broker's atomic SQLite outbox as the authoritative replay boundary.
  - [x] Wire the broker subscriber to n8n and prove outbox completion after one
    successful email delivery.
- [x] Perform a deliberate isolated warning and shutdown drill against the final
  container image without attaching external Ai or payment credentials.
- [x] Prevent arbitrary prompts and arbitrary payment amounts from reaching the
  public model/provider path.
- [x] Add structured server logs that omit prompts, secrets, nonces, full
  provider results, and sensitive receipt fields.
- [x] Redeploy the web application from a clean pushed commit.
- [x] Verify the production commit identifier and build metadata.

Acceptance gate: a fresh private browser completes the Buy an Item flow through
the hosted TaskFence broker, real GPT-5.6 agent, and Stripe sandbox, with no real
money movement and no client-visible secret.

### P0.3 Finish the flagship interaction

- [x] Four prescribed tasks and dropdown-only boundary fields exist.
- [x] The Authority Card, meters, event timeline, plain-English explainer, and
  newest-first agent activity stream exist.
- [x] The `test param breach` control defaults off and activates the deliberate
  over-ambitious action only when the user enables it.
- [x] The dramatic containment and bounded reconsideration sequence exists.
- [x] The movable, resizable Clara companion exists.
- [x] Browser narration exists and visible controls say `Ai Voice`.
- [x] The execution timeline ends with an unmistakable success or halted panel,
  a verified reason, visible Ai commentary, and queued spoken commentary.
- [x] Increase only the words `Choose a task below`; keep the rest of that
  instruction at its current size.
- [x] Make event progression wait until narration finishes, while retaining a
  minimum visual presentation time for each event.
- [x] Hold the completed video state until its narration finishes.
- [ ] Test voice-disabled, voice-enabled, unavailable-voice, rapid-click, and
  browser-autoplay behavior.
- [x] Verify through automated integration tests that the breach is not
  submitted when the toggle is off.
- [ ] Verify approve, decline, pause, resume, revoke, reset, and narrow-screen
  behavior in a clean browser.

Acceptance gate: no narration overlaps, no state jumps before its explanation
finishes, and a first-time user understands where to click without coaching.

### P0.4 Make the receipt the final proof artifact

- [x] Replace the small receipt status row with a satisfying signed proof card.
- [x] Show the Fence ID, decision, provider truth label, amount consumed,
  authority remaining, separate denial proof, receipt hash, signature verification, and
  timestamp without exposing secrets or raw provider data.
- [x] Add a clear `Verified` moment after the receipt signature check.
- [x] Allow a judge to expand a safe evidence view or copy a sanitized receipt.
- [x] Visually distinguish presentation video from cryptographic evidence.
- [ ] Add a receipt tamper demonstration only if it does not lengthen the main
  story.

Acceptance gate: the final screen answers, at a glance, what was authorized,
what ran, what was blocked, and why the claim is verifiable.

### P0.5 Complete the judge-facing documentation

- [x] Apache-2.0 license is present.
- [x] New-versus-existing work is described in the README.
- [x] Primary Codex task identifier is recorded.
- [x] Expand the README collaboration section with:
  - where Codex accelerated research, architecture, implementation, testing,
    media integration, and debugging;
  - the product, engineering, safety, and design decisions John made;
  - how GPT-5.6 is used in the running product;
  - the exact evidence that the core work occurred during the submission period.
- [x] Create `docs/dear-judges/TESTING_INSTRUCTIONS.md`.
- [x] Create `docs/dear-judges/HACKATHON_EVIDENCE.md`.
- [x] Create a concise threat model and link the existing control explainer.
- [x] Add third-party dependency and media notices.
- [x] Update stale README statements and centralize the current test snapshot.
- [x] Remove future-tense claims for completed work and clearly label remaining
  simulations.
- [ ] Ensure every judge-facing link works from the repository root after the
  final documentation commit.

Known technical truth items:

- [x] State that the observer narrates a completed backend event array rather
  than claiming live streaming.
- [x] State that the signed JWS covers the allowed-purchase receipt and the
  denial proof remains separate structured broker evidence.
- [x] State that the demo signing key is process-local and not a durable
  production identity.
- [x] Replace the legacy global `demoLand` metadata in `/health` with a
  provider-neutral service profile that directs provenance questions to each
  run and signed receipt. Deployed as broker image `taskfence-ai-broker:fd6a2c7`.
- [ ] Replace the MCP preview's fixed July 18 timestamp before advertising it as
  an installable quickstart. Until then it remains an experimental fixture.

Acceptance gate: a judge can understand, install, test, and verify TaskFence
without asking John a question.

### P0.6 Record and publish the demonstration video

- [x] Write a 60-to-90-second primary script, leaving room below the official
  three-minute limit.
- [ ] Include audio and explicitly show how Codex and GPT-5.6 contributed.
- [ ] Record one uninterrupted flagship flow:
  1. choose Buy an Item;
  2. set the Fence;
  3. activate `test param breach`;
  4. launch the agent;
  5. show the approved action;
  6. show the over-ambitious add-on denied before Stripe;
  7. show the user's reconsideration decision;
  8. end on the verified signed receipt.
- [ ] Use no copyrighted music, third-party trademark, or unlicensed visual.
- [ ] Add captions or on-screen text for every critical proof.
- [ ] Upload to YouTube as publicly visible.
- [ ] Verify playback, audio, resolution, and link access while signed out.

Acceptance gate: a judge who never opens the live demo can still understand the
problem, novelty, technical proof, user control, and final evidence.

### P0.7 Complete the submission and access requirements

- [ ] Save a draft entry well before the deadline.
- [ ] Select Developer Tools.
- [ ] Add the final title, elevator pitch, detailed description, thumbnail,
  public demo URL, YouTube URL, and repository URL.
- [ ] Run `/feedback` in the primary Codex task and copy the required Session ID.
- [ ] If the repository remains private, grant access to
  `testing@devpost.com` and `build-week-event@openai.com`.
- [ ] Confirm the live demo remains free and unrestricted through the end of the
  judging period on August 5, 2026.
- [ ] If any judge-facing page is protected, include working test credentials in
  the testing instructions.
- [ ] Confirm all submitted material is English.
- [ ] Review media ownership and third-party integration authorization.
- [ ] Submit before the final hour and save confirmation evidence.

Acceptance gate: every official required field and access path is independently
verified while signed out.

### P0.8 Final clean-room verification and freeze

- [ ] Clone the judge-accessible repository into a new temporary directory.
- [ ] Follow only the README and judge instructions.
- [ ] Install with the frozen lockfile.
- [ ] Run type checks, all tests, and production builds.
- [ ] Test TaskFence.me in a private browser with cache disabled.
- [ ] Test desktop and narrow-screen layouts.
- [ ] Test with voice enabled and disabled.
- [ ] Confirm no browser console errors, failed media loads, mixed-content
  requests, or cross-origin failures.
- [ ] Confirm the public flow cannot accept arbitrary prompts or live payment
  credentials.
- [ ] Confirm all truth labels match the actual run evidence.
- [ ] Rotate the Stripe account password after the RealDeal audit, update the
  protected local credential record, confirm Stripe account MFA is active, and
  review the sandbox activity log for anything unexpected.
- [ ] Freeze feature work by July 21 at noon Eastern.
- [ ] Reserve the final four hours for URLs, access, upload, and submission
  review only.

Acceptance gate: the exact public story in the video works from a clean browser
without local services.

## P1: Do only after every P0 item is green

- [ ] Add an automated continuous-integration workflow for install, type check,
  tests, build, and secret scanning.
- [ ] Add explicit accessibility checks for keyboard control, focus order,
  reduced motion, contrast, captions, and screen-reader labels.
- [x] Add rate-limit, bounded-body, persistent-budget, anomaly, alert-delivery,
  retry, and automatic-shutdown tests for the public broker.
- [x] Add one-time email milestones for 20, 100, 500, and 1,000 approximate
  Turnstile-verified client buckets, using only keyed HMAC fingerprints and
  keeping normal audience growth outside the automatic shutdown counter.
- [x] Add a hardened Docker Compose package for the local broker.
- [ ] Add an installable Codex plugin or polished MCP quickstart.
- [ ] Add one concise architecture diagram to the judge packet.
- [ ] Add a replay or receipt-tamper bonus button if it does not complicate the
  flagship flow.

## Cut list for this hackathon

Do not spend submission-critical time on these:

- Alpaca paper trading
- Amadeus flight booking
- Plaid transfers
- microphone input
- AgenticDID integration
- Midnight integration
- arbitrary-depth agent delegation
- enterprise accounts or organization management
- mobile applications
- a general-purpose shell, browser, database, or payment agent
- broad visual redesign after the flagship flow is coherent

The four task cards may remain, but Buy an Item is the only task that needs the
full RealDeal path for this submission. All other paths must remain honestly
labeled.

## John handoff list

These items require John or an account-owner action:

- [ ] Confirm individual versus EnterpriseZK Labs entry.
- [ ] Confirm the Developer Tools category.
- [ ] Keep OpenAI API billing available for final verification and the public
  demo budget.
- [x] Approve and provision the selected hosted Bun runtime.
- [x] Enter encrypted OpenAI and Stripe sandbox credentials in the hosting
  provider, never in source control or chat.
- [ ] Run `/feedback` in the primary Codex task if Clara cannot invoke the UI
  command directly.
- [ ] Share the private repository with the two official judging addresses, or
  decide to make it public before submission.
- [ ] Upload the final video to YouTube and confirm public visibility.
- [ ] Submit the final Devpost form and save its confirmation.

## Final submission countdown

### Completed foundation, July 19

- Finish narration pacing and the small instruction-font correction.
- Lock the hosted broker architecture.
- Connect the public OpenAI-plus-Stripe sandbox gateway.
- Deploy the latest clean web commit.
- Verify one complete public flagship flow.

### Monday, July 20, current focus

- Finish the documentation consistency pass and automated validation.
- Run adversarial, narrow-screen, voice, and clean-browser checks against the
  final release commit.
- Confirm judge instructions, evidence record, threat model, rights notice, and README.
- Rehearse and record the final video.
- Upload a first public YouTube version and verify it while signed out.

### Tuesday, July 21

- Fix blockers only.
- Run one final credentialed public proof.
- Freeze code by noon Eastern.
- Complete repository access and the `/feedback` requirement.
- Finalize the entry by 4:00 PM Eastern.
- Recheck every URL and submit well before 8:00 PM Eastern.

## Official requirements cross-check

The [OpenAI Build Week official rules](https://openai.devpost.com/rules) are the
authority. This checklist records the requirements most likely to affect the
project:

- [x] The project was newly created during the submission period, with dated
  commits distinguishing prior foundations from new TaskFence work.
- [x] The project uses Codex and GPT-5.6.
- [x] The selected Developer Tools track fits the product.
- [ ] The submitted project runs consistently as depicted.
- [ ] The text description explains features and functionality.
- [ ] The public YouTube demonstration is under three minutes and includes
  audio, the working project, and Codex/GPT-5.6 use.
- [ ] The code repository is public with licensing or privately shared with the
  two official judging addresses.
- [x] The README contains a complete Codex collaboration account.
- [ ] The submission includes the required `/feedback` Codex Session ID.
- [ ] Judges can access a free functioning demo through the judging period.
- [ ] Third-party APIs, SDKs, music, trademarks, and media comply with their
  terms and licensing requirements.

## Definition of submission-ready

TaskFence is ready only when a signed-out judge can open TaskFence.me, configure
one Fence, run a real GPT-5.6 agent through the hosted TaskFence broker and Stripe
sandbox, witness a controlled out-of-bounds proposal denied before the provider,
make the human reconsideration decision, and finish on a verified signed minimal
purchase receipt beside separate denial proof.

The video, README, judge packet, repository access, and Devpost entry must tell
that same story with no unsupported claim and no hidden local dependency.
