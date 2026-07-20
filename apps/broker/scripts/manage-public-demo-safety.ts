import { Database } from "bun:sqlite";

const RESET_CONFIRMATION_PHRASE =
  "I_UNDERSTAND_THIS_REENABLES_THE_PUBLIC_DEMO";

interface CircuitBreakerStatusRow {
  is_open: number;
  reason_code: string;
  tripped_at: string;
}

interface CountRow {
  record_count: number;
}

interface ReachedMilestoneRow {
  milestone_threshold: number;
  reached_at: string;
  approximate_unique_client_count: number;
}

function openSafetyDatabase(): Database {
  const databasePath =
    process.env.TASKFENCE_PUBLIC_DEMO_BUDGET_DATABASE_PATH?.trim();
  if (databasePath === undefined || databasePath.length === 0) {
    throw new Error(
      "TASKFENCE_PUBLIC_DEMO_BUDGET_DATABASE_PATH is required for safety administration.",
    );
  }
  return new Database(databasePath, { readwrite: true, strict: true });
}

function showSafetyStatus(database: Database): void {
  const circuitBreakerStatus = database
    .query<CircuitBreakerStatusRow, []>(`
      SELECT is_open, reason_code, tripped_at
      FROM public_demo_circuit_breaker
      WHERE singleton_id = 1
    `)
    .get();
  const currentUtcDay = new Date().toISOString().slice(0, 10);
  const currentDayRequestCount = database
    .query<{ request_count: number }, [string]>(`
      SELECT request_count
      FROM public_demo_daily_budget
      WHERE utc_day = ?
    `)
    .get(currentUtcDay)?.request_count ?? 0;
  const pendingAlertCount = database
    .query<CountRow, []>(`
      SELECT COUNT(*) AS record_count
      FROM public_demo_security_alert_outbox
      WHERE delivery_state = 'pending'
    `)
    .get()?.record_count ?? 0;
  const deliveredAlertCount = database
    .query<CountRow, []>(`
      SELECT COUNT(*) AS record_count
      FROM public_demo_security_alert_outbox
      WHERE delivery_state = 'delivered'
    `)
    .get()?.record_count ?? 0;
  const approximateUniqueVerifiedClientBucketCount = database
    .query<CountRow, []>(`
      SELECT COUNT(*) AS record_count
      FROM public_demo_verified_client_fingerprints
    `)
    .get()?.record_count ?? 0;
  const reachedVerifiedClientMilestones = database
    .query<ReachedMilestoneRow, []>(`
      SELECT
        milestone_threshold,
        reached_at,
        approximate_unique_client_count
      FROM public_demo_verified_client_milestones
      ORDER BY milestone_threshold ASC
    `)
    .all()
    .map((storedMilestone) => ({
      milestoneThreshold: storedMilestone.milestone_threshold,
      reachedAt: storedMilestone.reached_at,
      approximateUniqueClientCount:
        storedMilestone.approximate_unique_client_count,
    }));

  console.info(
    JSON.stringify(
      {
        circuitBreakerOpen: circuitBreakerStatus?.is_open === 1,
        circuitBreakerReason:
          circuitBreakerStatus?.reason_code ?? "never-tripped",
        circuitBreakerTrippedAt: circuitBreakerStatus?.tripped_at ?? null,
        currentUtcDay,
        currentDayAdmittedRequestCount: currentDayRequestCount,
        pendingSecurityAlertCount: pendingAlertCount,
        deliveredSecurityAlertCount: deliveredAlertCount,
        approximateUniqueVerifiedClientBucketCount,
        reachedVerifiedClientMilestones,
      },
      null,
      2,
    ),
  );
}

function resetCircuitBreaker(database: Database): void {
  if (Bun.argv[3] !== RESET_CONFIRMATION_PHRASE) {
    throw new Error(
      `Reset refused. Re-run with the exact confirmation phrase: ${RESET_CONFIRMATION_PHRASE}`,
    );
  }

  const resetAt = new Date().toISOString();
  database
    .query<unknown, [string]>(`
      INSERT INTO public_demo_circuit_breaker (
        singleton_id,
        is_open,
        reason_code,
        tripped_at
      ) VALUES (1, 0, 'operator-reset', ?)
      ON CONFLICT (singleton_id) DO UPDATE SET
        is_open = 0,
        reason_code = 'operator-reset',
        tripped_at = excluded.tripped_at
    `)
    .run(resetAt);
  console.info(
    "The public-demo circuit breaker is closed. Existing daily limits and alert evidence were preserved.",
  );
}

const requestedCommand = Bun.argv[2];
const database = openSafetyDatabase();
try {
  if (requestedCommand === "status") {
    showSafetyStatus(database);
  } else if (requestedCommand === "reset") {
    resetCircuitBreaker(database);
  } else {
    throw new Error("Use the status or reset command.");
  }
} finally {
  database.close();
}
