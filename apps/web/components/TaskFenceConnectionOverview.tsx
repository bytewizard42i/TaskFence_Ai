const connectedSystemCards = [
  {
    status: "PUBLIC EXPERIENCE",
    title: "Vercel + Next.js",
    description:
      "TaskFence.me serves the responsive control panel where the user chooses an intent, defines boundaries, and reviews the Authority Card.",
  },
  {
    status: "EDGE DEFENSE",
    title: "Cloudflare",
    description:
      "DNS, TLS, proxy protection, and Turnstile screen public traffic before a browser request can consume the protected demonstration budget.",
  },
  {
    status: "PRIVATE GATEWAY",
    title: "Hostinger VPS + Docker",
    description:
      "The TaskFence broker runs in a hardened container on a private server. A Cloudflare Tunnel reaches it without exposing the broker port directly.",
  },
  {
    status: "REAL AI ADAPTER",
    title: "OpenAI agent",
    description:
      "For the connected purchase path, a credentialed OpenAI agent proposes structured actions. It can propose, but it cannot authorize itself.",
  },
  {
    status: "ENFORCEMENT CORE",
    title: "TaskFence policy + ledger",
    description:
      "Deterministic rules check scope, money, time, and action count. SQLite reserves authority before execution and prevents concurrent overspending.",
  },
  {
    status: "TEST MODE",
    title: "Stripe sandbox",
    description:
      "Only an approved, minimized purchase request reaches Stripe's real test API. Test credentials are enforced, so no real money can move.",
  },
  {
    status: "CRYPTOGRAPHIC PROOF",
    title: "Signed receipt",
    description:
      "TaskFence filters the provider response, settles the reservation, and signs the decision record so later tampering can be detected.",
  },
  {
    status: "OPERATOR SAFETY",
    title: "SQLite outbox + n8n + email",
    description:
      "Reduced security events are stored durably, HMAC-signed, verified by n8n, and delivered by email with plain-English guidance for John.",
  },
] as const;

const connectedPurchaseFlow = [
  ["01", "Intent", "The user chooses the purchase and its exact limits."],
  ["02", "Propose", "OpenAI returns a structured action request."],
  ["03", "Decide", "TaskFence independently allows or denies it."],
  ["04", "Reserve", "The ledger locks the permitted capacity once."],
  ["05", "Execute", "Only the allowed request reaches Stripe test mode."],
  ["06", "Prove", "The sanitized result becomes a signed receipt."],
] as const;

/**
 * Gives judges and curious users a truthful map of the production demonstration.
 * The connected purchase slice is distinguished from the three future-provider
 * previews so the presentation stays impressive without overstating readiness.
 */
export function TaskFenceConnectionOverview() {
  return (
    <section
      className="taskfence-connection-overview"
      aria-labelledby="taskfence-connection-overview-title"
    >
      <header className="taskfence-connection-overview-header">
        <div>
          <p className="taskfence-connection-overview-eyebrow">
            THE WORKING SYSTEM, END TO END
          </p>
          <h2 id="taskfence-connection-overview-title">
            What is actually connected right now
          </h2>
          <p>
            The purchase demonstration is a complete vertical slice: a real
            OpenAI agent proposes the action, TaskFence controls it, Stripe&apos;s
            test environment executes only what passed, and the system returns
            signed proof. No real money moves.
          </p>
        </div>
        <div className="taskfence-connected-path-status">
          <span aria-hidden="true" />
          <div>
            <small>CONNECTED VERTICAL SLICE</small>
            <strong>BUY AN ITEM</strong>
          </div>
        </div>
      </header>

      <div
        className="taskfence-connected-purchase-flow"
        aria-label="Connected purchase execution flow"
      >
        {connectedPurchaseFlow.map(
          ([stageNumber, stageTitle, stageDescription]) => (
            <article key={stageNumber}>
              <span>{stageNumber}</span>
              <strong>{stageTitle}</strong>
              <p>{stageDescription}</p>
            </article>
          ),
        )}
      </div>

      <div className="taskfence-connected-system-grid">
        {connectedSystemCards.map((connectedSystemCard) => (
          <article key={connectedSystemCard.title}>
            <span>{connectedSystemCard.status}</span>
            <h3>{connectedSystemCard.title}</h3>
            <p>{connectedSystemCard.description}</p>
          </article>
        ))}
      </div>

      <div className="taskfence-connection-truth-note">
        <strong>Clear boundary:</strong>
        <p>
          Book a flight, transfer money, and buy a stock currently demonstrate
          the reusable Fence interface. Their external provider adapters are
          future work. The buy-an-item path is the connected, executable proof.
        </p>
      </div>
    </section>
  );
}
