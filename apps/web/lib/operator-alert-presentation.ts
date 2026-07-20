export const operatorEmailAlertTriggerTypes = [
  "client-rate-limit-reached",
  "concurrency-limit-reached",
  "daily-budget-reached",
  "daily-budget-storage-unavailable",
  "invalid-trusted-clock",
  "invalid-browser-origin",
  "oversized-request-body",
  "verified-client-milestone-reached",
  "circuit-breaker-opened",
] as const;

export const operatorEmailAlertTriggerLabels = [
  "A client reaches its request limit",
  "Concurrent-run capacity is reached",
  "The persistent daily run budget is exhausted",
  "The safety database becomes unavailable",
  "The trusted server clock becomes invalid",
  "A request arrives from an unapproved browser origin",
  "A request body exceeds the approved size ceiling",
  "Verified audience traffic reaches a configured milestone",
  "The persistent emergency circuit breaker opens",
] as const;

/**
 * This model is intentionally illustrative. The public browser must never read
 * the private alert outbox, visitor fingerprints, or Gmail delivery history.
 */
export const illustrativeOperatorEmailAlert = {
  truthLabel: "ILLUSTRATIVE READOUT - THIS PANEL DID NOT SEND AN EMAIL",
  plainEnglish:
    "TaskFence observed approximately 100 distinct Turnstile-verified client buckets.",
  recommendedAction:
    "Review Cloudflare analytics for unusual automation or geographic spikes. This milestone is a traffic clue, not proof of an attack, and no circuit reset is required.",
  technicalRecord: [
    ["Severity", "WARNING"],
    ["Event type", "verified-client-milestone-reached"],
    ["Occurred at", "Server-recorded UTC time"],
    ["Event ID", "Unique identifier generated per alert"],
    ["Source", "taskfence-public-demo-security"],
    ["Schema", "1.0"],
  ],
} as const;
