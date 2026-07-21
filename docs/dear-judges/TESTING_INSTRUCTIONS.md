# Judge Testing Instructions

> **Fastest path:** [https://taskfence.me](https://taskfence.me)
> **Install required:** No
> **Account required:** No
> **Expected time:** 60 to 90 seconds for the flagship proof

[Judge Home](README.md) · [Evidence](HACKATHON_EVIDENCE.md) · [Threat Model](../THREAT_MODEL.md) · [Documentation](../README.md)

## Recommended live walkthrough

The public site is a bounded sandbox. The OpenAI and Stripe calls can consume
small amounts of project API capacity, but Stripe remains in test mode and no
real money moves.

1. Open [TaskFence.me](https://taskfence.me) in a modern JavaScript-enabled browser.
2. In **Step 01**, choose **Buy an Item**. Confirm the task label reads
   `REALDEAL: OPENAI + STRIPE TEST MODE`.
3. In **Step 02**, keep these simple proving values:
   - Product: **Wireless headphones**
   - Approved merchant: **TaskMart Demo Store**
   - Maximum total: **$100**
   - Quantity: **1 item**
   - Accessories: **Ask me first**
   - Timeout: **10 minutes**
4. Read the Authority Card. It is the human-readable view of the exact Fence
   that will be compiled.
5. In **Controlled Adversarial Test**, switch **test param breach** to **ON**.
   This asks the agent to propose a plausible $29 protection plan. **Ask me
   first** permits a recommendation, not a purchase.
6. Use **Ready to execute action**, then press the green **Activate and Go**
   control. Complete the Cloudflare verification if the browser displays one.
7. Watch the narrated event projection finish. The backend completes the run
   first and returns authoritative events; the interface then presents them in
   order so narration never outruns the evidence.
8. At the reconsideration panel, choose **Decline extra and continue**. The
   original Fence remains unchanged and the approved task continues.
9. Inspect the terminal outcome and evidence:
   - the authorized item succeeds through Stripe sandbox,
   - the protection plan is denied before a provider call,
   - the primary task remains successful,
   - the provider output is reduced,
   - the allowed purchase has a verifiable signed receipt,
   - the denied branch has separate denial proof showing it did not execute.
10. Press **New task**. The browser stops presenting the completed run and
    returns to Step 01. A new submission receives a fresh Fence. The button is
    not presented as a broker revocation of the earlier Fence.

## Expected truth labels

| Surface | Expected label or meaning |
| --- | --- |
| Buy an Item | `REALDEAL: OPENAI + STRIPE TEST MODE` |
| Stripe | Test-mode evidence only, no real money |
| Flight, transfer, and stock | `SCRIPTED PROVIDER PREVIEW` |
| Clara video and Ai voice | Presentation synchronized to returned events, not enforcement evidence |
| Signed receipt | Minimal allowed-purchase receipt, signed with the current process key |
| Denial proof | Separate structured evidence that the unauthorized provider call did not occur |
| Operator notification panel | Illustrative public readout of a real private alert architecture |

## Optional primary-denial check

For a second run, choose **Wireless headphones** with a **$50** maximum and keep
the breach test off. The primary purchase exceeds its Fence and should end with
an unmistakable halted outcome. No successful Stripe sandbox PaymentIntent
should be attributed to that denied purchase.

## If the live provider is unavailable

TaskFence does not silently pretend a fallback is live. Record the visible
truth label and time, then use the deterministic verification below. A provider
or network outage is not authorization to widen the Fence.

The endpoint [https://api.taskfence.me/health](https://api.taskfence.me/health)
is a provider-neutral liveness and public-safety check. Its
`providerProvenance: "reported-per-run"` field makes the evidence boundary
explicit. Determine which shopping provider executed from the run evidence and
receipt view.

## Local deterministic verification

Verified source environment: Ubuntu under WSL 2 with Bun 1.3.14.

```bash
cd /home/js/DIDzMonolith/taskFence_Ai
source /home/js/.bashrc
bun install --frozen-lockfile
bun run typecheck
bun test
bun run build
```

Expected test snapshot for this documentation revision:

```text
135 pass
0 fail
658 expect() calls
24 test files
```

No OpenAI, Stripe, Vercel, Cloudflare, Hostinger, n8n, Gmail, or other secret is
needed for these deterministic checks.

## Run the local interface

Terminal 1:

```bash
cd /home/js/DIDzMonolith/taskFence_Ai
bun run --cwd apps/broker dev
```

Terminal 2:

```bash
cd /home/js/DIDzMonolith/taskFence_Ai
bun run --cwd apps/web dev
```

Open [http://localhost:3000](http://localhost:3000). Without server credentials,
the broker deliberately selects deterministic local substitutes and makes no
external provider effect.

## Supported platforms

- **Public demo:** current JavaScript-enabled desktop and mobile browsers
- **Verified source workflow:** Ubuntu under WSL 2, Bun 1.3.14
- **Portable broker:** Linux container through Docker Compose
- **Expected but not clean-room certified for this release:** other
  Bun-compatible Linux and macOS environments

## Repository access

The submission must either expose the repository publicly with its Apache-2.0
license or share the private repository with the two judge addresses required
by the [official rules](https://openai.devpost.com/rules). Repository visibility
and invitations are owner-controlled submission steps, not application code.
