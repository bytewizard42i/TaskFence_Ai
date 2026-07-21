# TaskFence Ai Investor Diligence Checklist

> Status: ACTIVE DRAFT
>
> Last verified: 2026-07-20
>
> Purpose: questions and evidence we should be able to answer before investor conversations.

Legend: `[x]` verified in the current prototype, `[~]` partially demonstrated or
prototype-only, `[ ]` not yet validated.

## Product proof

- [x] A judge can use [TaskFence.me](https://taskfence.me) without receiving private credentials.
- [x] The RealDeal **Buy an Item** path can complete one useful authorized action.
- [x] Automated tests prove an over-budget action denies before provider execution.
- [x] The controlled protection-plan breach denies outside-scope execution before the provider call.
- [x] Revocation stops the next otherwise valid action in the authoritative ledger tests and interface flow.
- [x] Real OpenAI, Stripe sandbox, scripted preview, and presentation-only behaviors are labeled.
- [~] The Ed25519 demo receipt verifies and detects tampering, but its current signing identity is process-local rather than a durable production trust anchor.
- [x] The quality baseline is 135 passing tests with 658 assertions.

## Technical diligence

- [x] The evaluator is deterministic and test-covered.
- [x] Model output is schema-validated and treated as untrusted input.
- [x] Provider credentials are isolated inside the broker and are never exposed to the agent.
- [x] Cumulative money and action capacity are reserved before execution.
- [x] Idempotency keys and context nonces are enforced.
- [~] Direct child Fences are required to narrow authority, but the current protocol supports depth one only.
- [~] Ledger projection is reconstructible in tests, but the public action ledger is process-local and not yet durable across broker replacement.
- [x] Structured logs omit prompts, secrets, unrestricted provider results, and sensitive receipt fields.
- [ ] Complete an independent security review, dependency review, and adversarial browser assessment.
- [ ] Establish durable signing-key custody, rotation, recovery, and public verification policy.

## Market diligence

- Which buyer signs first: CISO, platform engineering, developer tools, compliance, or product owner?
- Which urgent workflow creates willingness to pay?
- What existing tools does TaskFence replace, extend, or sit beside?
- Is the wedge too narrow, too broad, or just right?
- Which design partners can test agentic commerce, developer agents, or internal operations?
- Which named products overlap with TaskFence, and which claimed differences survive a reproducible prior-art audit?
- Which observed customer loss, delay, or risk creates measurable urgency rather than general interest?

## Business diligence

- What is free and what is paid?
- Can the open-source core create adoption without giving away the commercial product?
- What is the expected average contract value by segment?
- What proof is required before enterprise buyers trust it?
- Which integrations are essential for paid pilots?

## Legal and compliance diligence

- [~] Apache-2.0 is present; counsel has not reviewed the intended open-core strategy.
- [ ] Complete third-party asset, generated-media, music, font, and trademark provenance review.
- [~] The repository contains a new-versus-existing disclosure; the final Devpost wording still requires review.
- [x] The public provider uses Stripe sandbox credentials and cannot move real money.
- [~] Privacy and retention claims are conservative, but no formal privacy or data-retention assessment has been completed.
- [ ] Confirm repository access for the required judging accounts before submission.
- [ ] Confirm ownership and entity representation for every submitted artifact.

## Investor materials still needed

- [ ] 10-slide pitch deck
- [ ] Public demonstration video
- [~] High-level protocol-flow artwork exists; a one-page investor technical architecture diagram remains
- [ ] Standalone threat model and external review plan
- [~] Repository roadmap exists; a release-ready open-source plan remains
- [ ] Design-partner target list backed by direct outreach
- [~] Pricing hypotheses exist; a validated pricing page does not
- [ ] Founder story and EnterpriseZK Labs context
- [ ] Named competitive comparison with sourced, current product evidence
- [ ] Data room index covering intellectual property, licenses, architecture, tests, deployment, and security evidence
