# TaskFence Ai Investor Diligence Checklist

> Status: ACTIVE DRAFT
>
> Purpose: questions we should be able to answer before investor conversations.

## Product proof

- Can a judge run the demo without private credentials?
- Does at least one useful action succeed?
- Does at least one over-budget action deny before provider execution?
- Does at least one out-of-scope action deny before provider execution?
- Does revocation stop the next otherwise valid action?
- Are simulated, sandbox, and live behaviors labeled?
- Can a receipt be verified?

## Technical diligence

- Is the evaluator small, deterministic, and test-covered?
- Are model outputs always treated as untrusted input?
- Are provider credentials isolated from the agent?
- Is cumulative capacity reserved before execution?
- Are idempotency keys and nonces enforced?
- Are child Fences strictly narrower than parent Fences?
- Can state be reconstructed from source-of-truth records and receipts?
- Do logs avoid prompts, secrets, unrestricted provider responses, and private data?

## Market diligence

- Which buyer signs first: CISO, platform engineering, developer tools, compliance, or product owner?
- Which urgent workflow creates willingness to pay?
- What existing tools does TaskFence replace, extend, or sit beside?
- Is the wedge too narrow, too broad, or just right?
- Which design partners can test agentic commerce, developer agents, or internal operations?

## Business diligence

- What is free and what is paid?
- Can the open-source core create adoption without giving away the commercial product?
- What is the expected average contract value by segment?
- What proof is required before enterprise buyers trust it?
- Which integrations are essential for paid pilots?

## Legal and compliance diligence

- Does Apache-2.0 match the intended open-core strategy?
- Are third-party assets and generated media properly allowed for repository use?
- Does the Devpost submission disclose pre-existing work and hackathon-period work clearly?
- Does the product avoid real money movement during public judging?
- Are privacy and data retention claims conservative and accurate?

## Investor materials still needed

- 10-slide pitch deck
- demo video
- one-page technical architecture diagram
- threat model
- open-source release plan
- design partner target list
- pricing page draft
- founder story and EnterpriseZK Labs context
