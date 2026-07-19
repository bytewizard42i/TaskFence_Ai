import { randomUUID } from "node:crypto";
import { SqlitePublicDemoSecurityStore } from "../src/public-demo/security-store";

const ALERT_DRILL_CONFIRMATION_PHRASE =
  "I_UNDERSTAND_THIS_SENDS_A_REAL_TEST_ALERT";

function readPersistentSafetyDatabasePath(): string {
  const configuredDatabasePath =
    process.env.TASKFENCE_PUBLIC_DEMO_BUDGET_DATABASE_PATH?.trim();
  if (configuredDatabasePath === undefined || configuredDatabasePath.length === 0) {
    throw new Error(
      "TASKFENCE_PUBLIC_DEMO_BUDGET_DATABASE_PATH is required for an alert drill.",
    );
  }
  return configuredDatabasePath;
}

function requireExplicitAlertDrillConfirmation(): void {
  if (Bun.argv[2] !== ALERT_DRILL_CONFIRMATION_PHRASE) {
    throw new Error(
      `Alert drill refused. Re-run with the exact confirmation phrase: ${ALERT_DRILL_CONFIRMATION_PHRASE}`,
    );
  }
}

requireExplicitAlertDrillConfirmation();

const persistentSecurityStore = new SqlitePublicDemoSecurityStore(
  readPersistentSafetyDatabasePath(),
);
try {
  const testEventIdentifier = randomUUID();

  /*
   * This deliberately bypasses public traffic and adds one reduced, clearly
   * labelled test event to the same durable outbox used by real containment
   * events. The running broker dispatcher must then sign, deliver, and mark it
   * complete. It does not open or reset the public-demo circuit breaker.
   */
  persistentSecurityStore.enqueue({
    eventId: testEventIdentifier,
    eventType: "client-rate-limit-reached",
    severity: "warning",
    occurredAt: new Date().toISOString(),
    summary:
      "Controlled end-to-end security alert delivery drill. No real incident occurred.",
  });

  console.info(
    JSON.stringify({
      alertDrillQueued: true,
      eventId: testEventIdentifier,
      publicDemoCircuitStateChanged: false,
    }),
  );
} finally {
  persistentSecurityStore.close();
}
