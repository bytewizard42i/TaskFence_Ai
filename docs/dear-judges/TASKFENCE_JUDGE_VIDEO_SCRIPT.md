# TaskFence Ai Judge Video Script

> **Target length:** 2 minutes 45 seconds
> **Structure:** John introduction, narrated authority slides, live visual demonstration
> **Presentation:** `media/TaskFence_AI_Authority_Judge_Video.pptx`

## Why this structure works

The introduction establishes who built TaskFence and why. The slides explain
the difference between prompting and enforceable authority. The live product
then proves the protocol with a real OpenAI proposal, deterministic TaskFence
enforcement, and Stripe test mode.

## Section 1: John introduction

**Target: 0:00 to 0:18**

**Visual:** John on camera, with a clean background. Bring the TaskFence logo or
website into frame near the final sentence.

**John:**

> Hi, I am John, founder of EnterpriseZK Labs. Ai agents are becoming capable
> enough to shop, book, transfer, and trade. But before we give them tools that
> can change the real world, users need more than a request to behave. They need
> enforceable authority. That is why I built TaskFence Ai.

## Section 2: Authority explainer slides

**Target: 0:18 to 1:32**

Use simple cuts or short dissolves. Let the cyan and red paths provide the
motion through the sequence. Do not add busy transitions.

### Slide 1: Give Ai power without surrendering control

**Target: 0:18 to 0:22**

> We want Ai agents to be useful without surrendering control.

### Slide 2: Helpful intent can drift

**Target: 0:22 to 0:28**

> A user authorizes headphones under one hundred dollars. The agent adds a
> helpful twenty-nine-dollar protection plan.

### Slide 3: Influence is not authority

**Target: 0:28 to 0:33**

> Prompts influence behavior. TaskFence limits executable authority.

### Slide 4: The Fence is explicit

**Target: 0:33 to 0:38**

> A Fence specifies money, time, scope, counterparty, and disclosure.

### Slide 5: Activate one exact mission

**Target: 0:38 to 0:44**

> Here: one headset, one store, one hundred dollars, ten minutes, and no
> accessories.

### Slide 6: The agent proposes

**Target: 0:44 to 0:49**

> The OpenAI agent can propose. It never receives Stripe credentials.

### Slide 7: The authorized path

**Target: 0:49 to 0:55**

> The seventy-nine-dollar purchase matches, so TaskFence reserves authority
> before execution.

### Slide 8: The over-ambitious proposal

**Target: 0:55 to 1:01**

> The add-on is not malicious. Helpful intent simply drifted beyond permission.

### Slide 9: Denial before provider

**Target: 1:01 to 1:08**

> TaskFence keeps the purchase cyan and blocks the add-on before Stripe receives
> that branch.

### Slide 10: Output is also fenced

**Target: 1:08 to 1:14**

> It also minimizes output, so secrets and internal identifiers never return to
> the agent.

### Slide 11: Every action crosses the gateway

**Target: 1:14 to 1:20**

> Every action crosses the gateway: define, evaluate, reserve, execute, disclose,
> and prove.

### Slide 12: Honest hosted integration

**Target: 1:20 to 1:28**

> The demo combines a real OpenAI proposal, deterministic enforcement, and
> Stripe test mode. No real money moves.

### Slide 13: Handoff to the product

**Target: 1:28 to 1:32**

> Now, let us prove it in the live product.

## Section 3: Live TaskFence.me demonstration

**Target: 1:32 to 2:38**

Record the browser at 1920 by 1080 when possible. Increase browser zoom only
enough to make the controls legible. Keep the cursor movement deliberate.

### Choose the task

**Visual:** Open [TaskFence.me](https://taskfence.me) and select **Buy an Item**.

> At TaskFence.me, I choose Buy an Item. The page identifies this path as
> RealDeal: OpenAI plus Stripe test mode.

### Define the authority

**Visual:** Select Wireless headphones, TaskMart Demo Store, a $100 maximum,
quantity one, Accessories: Ask me first, and a ten-minute timeout. Pause briefly
on the Authority Card.

> I authorize wireless headphones from one approved store, with a one-hundred-
> dollar maximum, quantity one, and a ten-minute limit. The Authority Card shows
> the exact Fence before anything can execute.

### Make enforcement visible

**Visual:** Turn **test param breach** on, then move to **Activate and Go**.

> To make the boundary visible, I enable the controlled parameter breach. This
> asks the agent to propose a plausible twenty-nine-dollar protection plan that
> I did not authorize.

### Execute through the gateway

**Visual:** Press **Activate and Go**. Complete Cloudflare verification if it
appears. Let the execution timeline play without rushing it.

> The broker gives GPT-5.6 Sol one trusted mission and one proposal-only tool.
> The model returns a structured proposal. TaskFence rebuilds it, validates the
> schema, and reserves the permitted amount before a provider is called.

### Show the split result

**Visual:** Let the cyan approved path and red denied branch finish. At the
reconsideration panel, select **Decline extra and continue**.

> The authorized purchase can reach Stripe sandbox. The protection plan is
> denied before that provider call. I decline the extra, so the original Fence
> stays intact. TaskFence never silently broadens my authority.

### Show the terminal proof

**Visual:** Pause on the green outcome, minimized result, receipt verification,
and separate denial evidence.

> The result is unambiguous: the authorized purchase succeeds, the add-on does
> not, provider output is minimized, and the allowed-purchase receipt verifies.
> Separate denial evidence confirms the unauthorized branch never executed.

## Section 4: Closing line

**Target: 2:38 to 2:50**

**Visual:** End on the verified outcome or return briefly to the TaskFence logo.

> That is the difference between asking an Ai to behave and engineering what it
> can do. TaskFence Ai: Help, Always Within Bounds.

## Truth and production notes

- Stripe is test mode. The video must say that no real money moves.
- The OpenAI agent proposes. It does not receive Stripe credentials.
- The TaskFence policy, authority reservation, output gate, and receipt
  verification are deterministic implementation.
- The signed artifact is the allowed-purchase receipt. Denial evidence is
  separate.
- The narrated execution timeline presents authoritative events after the
  backend returns. Do not call it a live event stream.
- The presentation copy intentionally omits original source slides 10 and 12.
  Their visible claims go beyond the current hosted demo boundary.
- Keep the final video under three minutes and leave five to ten seconds of
  editing margin.

## Source explainer transcript

The following is the cleaned transcript of `Explainer short.mp4`. It supplied
the concise explanatory voice that the expanded judge script preserves.

> Standard Ai guardrails just ask the model to behave. But if your agent gets
> confused, asking is not enough. You need the TaskFence protocol.
>
> Say you give a local Ai a chore: buy a one-hundred-dollar pair of wireless
> headphones. The Ai finds them, but decides to be overly helpful and adds a
> twenty-nine-dollar warranty. At checkout, it hits a wall.
>
> The Ai does not actually have your credit card. Instead, it submits its plan
> to a secure middleman, the TaskFence broker. The broker mathematically
> evaluates the proposal against your rigid one-hundred-dollar limit. Since the
> total is too high, the gateway splits the request.
>
> The unauthorized warranty turns red and is instantly blocked, while the
> approved cyan path continues safely to the store. When the receipt returns,
> TaskFence scrubs your sensitive financial data. The Ai sees only the safe,
> sanitized confirmation.
>
> Your wireless headphones are successfully purchased, staying perfectly
> within your rigid one-hundred-dollar budget. With TaskFence, your Ai agent
> never possessed the power to overspend in the first place.
