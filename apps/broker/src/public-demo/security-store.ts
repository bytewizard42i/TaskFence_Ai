import { Database } from "bun:sqlite";
import type { PublicDemoDailyBudgetCounter } from "./daily-budget";
import type { PublicDemoSecurityEvent } from "./security-events";

export interface PublicDemoCircuitBreaker {
  isOpen(): boolean;
  trip(reasonCode: string, trippedAt: string): void;
}

export interface PendingPublicDemoSecurityAlert extends PublicDemoSecurityEvent {
  attemptCount: number;
}

export interface PublicDemoSecurityEventOutbox {
  enqueue(event: PublicDemoSecurityEvent): void;
  readPending(currentTime: string, maximumEvents: number): PendingPublicDemoSecurityAlert[];
  markDelivered(eventId: string, deliveredAt: string): void;
  markDeliveryFailed(eventId: string, nextAttemptAt: string): void;
}

export interface VerifiedClientMilestoneRecord {
  wasNewVerifiedClient: boolean;
  trackingLimitWasReached: boolean;
  approximateUniqueVerifiedClientCount: number;
  newlyReachedMilestoneThresholds: readonly number[];
}

export interface VerifiedClientMilestoneStore {
  recordVerifiedClientFingerprint(input: {
    clientFingerprint: string;
    observedAt: string;
    maximumTrackedClientFingerprints: number;
    milestoneThresholds: readonly number[];
  }): VerifiedClientMilestoneRecord;
}

export interface PublicDemoSecurityStore
  extends PublicDemoDailyBudgetCounter,
    PublicDemoCircuitBreaker,
    PublicDemoSecurityEventOutbox,
    VerifiedClientMilestoneStore {}

interface StoredDailyBudgetRow {
  request_count: number;
}

interface StoredCircuitBreakerRow {
  is_open: number;
}

interface StoredSecurityAlertRow {
  event_id: string;
  event_type: PublicDemoSecurityEvent["eventType"];
  severity: PublicDemoSecurityEvent["severity"];
  occurred_at: string;
  summary: string;
  attempt_count: number;
}

interface StoredRecordCountRow {
  record_count: number;
}

export class InMemoryPublicDemoSecurityStore
  implements PublicDemoSecurityStore
{
  private readonly requestCountByUtcDay = new Map<string, number>();
  private circuitBreakerIsOpen = false;
  private readonly pendingAlerts = new Map<
    string,
    PendingPublicDemoSecurityAlert
  >();
  private readonly verifiedClientFingerprints = new Set<string>();
  private readonly reachedVerifiedClientMilestones = new Set<number>();

  tryConsume(utcDayIdentifier: string, maximumRequestsPerUtcDay: number): boolean {
    const currentCount = this.requestCountByUtcDay.get(utcDayIdentifier) ?? 0;
    if (currentCount >= maximumRequestsPerUtcDay) return false;
    this.requestCountByUtcDay.set(utcDayIdentifier, currentCount + 1);
    return true;
  }

  isOpen(): boolean {
    return this.circuitBreakerIsOpen;
  }

  trip(): void {
    this.circuitBreakerIsOpen = true;
  }

  enqueue(event: PublicDemoSecurityEvent): void {
    this.pendingAlerts.set(event.eventId, { ...event, attemptCount: 0 });
  }

  readPending(
    _currentTime: string,
    maximumEvents: number,
  ): PendingPublicDemoSecurityAlert[] {
    return [...this.pendingAlerts.values()].slice(0, maximumEvents);
  }

  markDelivered(eventId: string): void {
    this.pendingAlerts.delete(eventId);
  }

  markDeliveryFailed(eventId: string): void {
    const event = this.pendingAlerts.get(eventId);
    if (event !== undefined) event.attemptCount += 1;
  }

  recordVerifiedClientFingerprint(input: {
    clientFingerprint: string;
    observedAt: string;
    maximumTrackedClientFingerprints: number;
    milestoneThresholds: readonly number[];
  }): VerifiedClientMilestoneRecord {
    if (this.verifiedClientFingerprints.has(input.clientFingerprint)) {
      return {
        wasNewVerifiedClient: false,
        trackingLimitWasReached: false,
        approximateUniqueVerifiedClientCount:
          this.verifiedClientFingerprints.size,
        newlyReachedMilestoneThresholds: [],
      };
    }

    if (
      this.verifiedClientFingerprints.size >=
      input.maximumTrackedClientFingerprints
    ) {
      return {
        wasNewVerifiedClient: false,
        trackingLimitWasReached: true,
        approximateUniqueVerifiedClientCount:
          this.verifiedClientFingerprints.size,
        newlyReachedMilestoneThresholds: [],
      };
    }

    this.verifiedClientFingerprints.add(input.clientFingerprint);
    const approximateUniqueVerifiedClientCount =
      this.verifiedClientFingerprints.size;
    const newlyReachedMilestoneThresholds = input.milestoneThresholds.filter(
      (milestoneThreshold) => {
        if (
          milestoneThreshold > approximateUniqueVerifiedClientCount ||
          this.reachedVerifiedClientMilestones.has(milestoneThreshold)
        ) {
          return false;
        }
        this.reachedVerifiedClientMilestones.add(milestoneThreshold);
        return true;
      },
    );

    return {
      wasNewVerifiedClient: true,
      trackingLimitWasReached: false,
      approximateUniqueVerifiedClientCount,
      newlyReachedMilestoneThresholds,
    };
  }

  close(): void {
    this.requestCountByUtcDay.clear();
    this.pendingAlerts.clear();
    this.verifiedClientFingerprints.clear();
    this.reachedVerifiedClientMilestones.clear();
  }
}

/** One durable authority store for cost ceilings, circuit state, and alerts. */
export class SqlitePublicDemoSecurityStore implements PublicDemoSecurityStore {
  private readonly database: Database;

  constructor(databasePath: string) {
    this.database = new Database(databasePath, {
      create: true,
      readwrite: true,
      strict: true,
    });
    this.database.run("PRAGMA journal_mode = WAL");
    this.database.run("PRAGMA synchronous = FULL");
    this.database.run("PRAGMA busy_timeout = 5000");
    this.createSchema();
  }

  tryConsume(utcDayIdentifier: string, maximumRequestsPerUtcDay: number): boolean {
    return this.database
      .transaction((): boolean => {
        const storedBudget = this.database
          .query<StoredDailyBudgetRow, [string]>(
            "SELECT request_count FROM public_demo_daily_budget WHERE utc_day = ?",
          )
          .get(utcDayIdentifier);
        if (
          storedBudget !== null &&
          storedBudget.request_count >= maximumRequestsPerUtcDay
        ) {
          return false;
        }

        const nextCount = (storedBudget?.request_count ?? 0) + 1;
        this.database
          .query<unknown, [string, number, string]>(`
            INSERT INTO public_demo_daily_budget (utc_day, request_count, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT (utc_day) DO UPDATE SET
              request_count = excluded.request_count,
              updated_at = excluded.updated_at
          `)
          .run(utcDayIdentifier, nextCount, new Date().toISOString());
        return true;
      })
      .immediate();
  }

  isOpen(): boolean {
    const storedState = this.database
      .query<StoredCircuitBreakerRow, []>(
        "SELECT is_open FROM public_demo_circuit_breaker WHERE singleton_id = 1",
      )
      .get();
    return storedState?.is_open === 1;
  }

  trip(reasonCode: string, trippedAt: string): void {
    this.database
      .query<unknown, [string, string]>(`
        INSERT INTO public_demo_circuit_breaker (
          singleton_id,
          is_open,
          reason_code,
          tripped_at
        ) VALUES (1, 1, ?, ?)
        ON CONFLICT (singleton_id) DO UPDATE SET
          is_open = 1,
          reason_code = CASE
            WHEN public_demo_circuit_breaker.is_open = 0 THEN excluded.reason_code
            ELSE public_demo_circuit_breaker.reason_code
          END,
          tripped_at = CASE
            WHEN public_demo_circuit_breaker.is_open = 0 THEN excluded.tripped_at
            ELSE public_demo_circuit_breaker.tripped_at
          END
      `)
      .run(reasonCode, trippedAt);
  }

  enqueue(event: PublicDemoSecurityEvent): void {
    this.database
      .query<unknown, [string, string, string, string, string, string]>(`
        INSERT OR IGNORE INTO public_demo_security_alert_outbox (
          event_id,
          event_type,
          severity,
          occurred_at,
          summary,
          next_attempt_at
        ) VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(
        event.eventId,
        event.eventType,
        event.severity,
        event.occurredAt,
        event.summary,
        event.occurredAt,
      );
  }

  readPending(
    currentTime: string,
    maximumEvents: number,
  ): PendingPublicDemoSecurityAlert[] {
    return this.database
      .query<StoredSecurityAlertRow, [string, number]>(`
        SELECT
          event_id,
          event_type,
          severity,
          occurred_at,
          summary,
          attempt_count
        FROM public_demo_security_alert_outbox
        WHERE delivery_state = 'pending' AND next_attempt_at <= ?
        ORDER BY occurred_at ASC
        LIMIT ?
      `)
      .all(currentTime, maximumEvents)
      .map((storedEvent) => ({
        eventId: storedEvent.event_id,
        eventType: storedEvent.event_type,
        severity: storedEvent.severity,
        occurredAt: storedEvent.occurred_at,
        summary: storedEvent.summary,
        attemptCount: storedEvent.attempt_count,
      }));
  }

  markDelivered(eventId: string, deliveredAt: string): void {
    this.database
      .query<unknown, [string, string]>(`
        UPDATE public_demo_security_alert_outbox
        SET delivery_state = 'delivered', delivered_at = ?
        WHERE event_id = ?
      `)
      .run(deliveredAt, eventId);
  }

  markDeliveryFailed(eventId: string, nextAttemptAt: string): void {
    this.database
      .query<unknown, [string, string]>(`
        UPDATE public_demo_security_alert_outbox
        SET attempt_count = attempt_count + 1, next_attempt_at = ?
        WHERE event_id = ?
      `)
      .run(nextAttemptAt, eventId);
  }

  recordVerifiedClientFingerprint(input: {
    clientFingerprint: string;
    observedAt: string;
    maximumTrackedClientFingerprints: number;
    milestoneThresholds: readonly number[];
  }): VerifiedClientMilestoneRecord {
    return this.database
      .transaction((): VerifiedClientMilestoneRecord => {
        const existingFingerprint = this.database
          .query<{ client_fingerprint: string }, [string]>(`
            SELECT client_fingerprint
            FROM public_demo_verified_client_fingerprints
            WHERE client_fingerprint = ?
          `)
          .get(input.clientFingerprint);
        const readApproximateUniqueCount = (): number =>
          this.database
            .query<StoredRecordCountRow, []>(`
              SELECT COUNT(*) AS record_count
              FROM public_demo_verified_client_fingerprints
            `)
            .get()?.record_count ?? 0;

        if (existingFingerprint !== null) {
          return {
            wasNewVerifiedClient: false,
            trackingLimitWasReached: false,
            approximateUniqueVerifiedClientCount:
              readApproximateUniqueCount(),
            newlyReachedMilestoneThresholds: [],
          };
        }

        const existingFingerprintCount = readApproximateUniqueCount();
        if (
          existingFingerprintCount >= input.maximumTrackedClientFingerprints
        ) {
          return {
            wasNewVerifiedClient: false,
            trackingLimitWasReached: true,
            approximateUniqueVerifiedClientCount: existingFingerprintCount,
            newlyReachedMilestoneThresholds: [],
          };
        }

        this.database
          .query<unknown, [string, string]>(`
            INSERT INTO public_demo_verified_client_fingerprints (
              client_fingerprint,
              first_seen_at
            ) VALUES (?, ?)
          `)
          .run(input.clientFingerprint, input.observedAt);

        const approximateUniqueVerifiedClientCount =
          existingFingerprintCount + 1;
        const newlyReachedMilestoneThresholds: number[] = [];
        for (const milestoneThreshold of input.milestoneThresholds) {
          if (milestoneThreshold > approximateUniqueVerifiedClientCount) {
            continue;
          }

          const existingMilestone = this.database
            .query<{ milestone_threshold: number }, [number]>(`
              SELECT milestone_threshold
              FROM public_demo_verified_client_milestones
              WHERE milestone_threshold = ?
            `)
            .get(milestoneThreshold);
          if (existingMilestone !== null) {
            continue;
          }

          this.database
            .query<unknown, [number, string, number]>(`
              INSERT INTO public_demo_verified_client_milestones (
                milestone_threshold,
                reached_at,
                approximate_unique_client_count
              ) VALUES (?, ?, ?)
            `)
            .run(
              milestoneThreshold,
              input.observedAt,
              approximateUniqueVerifiedClientCount,
            );
          newlyReachedMilestoneThresholds.push(milestoneThreshold);
        }

        return {
          wasNewVerifiedClient: true,
          trackingLimitWasReached: false,
          approximateUniqueVerifiedClientCount,
          newlyReachedMilestoneThresholds,
        };
      })
      .immediate();
  }

  close(): void {
    this.database.close();
  }

  private createSchema(): void {
    this.database.run(`
      CREATE TABLE IF NOT EXISTS public_demo_daily_budget (
        utc_day TEXT PRIMARY KEY,
        request_count INTEGER NOT NULL CHECK (request_count >= 0),
        updated_at TEXT NOT NULL
      ) STRICT
    `);
    this.database.run(`
      CREATE TABLE IF NOT EXISTS public_demo_circuit_breaker (
        singleton_id INTEGER PRIMARY KEY CHECK (singleton_id = 1),
        is_open INTEGER NOT NULL CHECK (is_open IN (0, 1)),
        reason_code TEXT NOT NULL,
        tripped_at TEXT NOT NULL
      ) STRICT
    `);
    this.database.run(`
      CREATE TABLE IF NOT EXISTS public_demo_security_alert_outbox (
        event_id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        severity TEXT NOT NULL CHECK (severity IN ('warning', 'critical')),
        occurred_at TEXT NOT NULL,
        summary TEXT NOT NULL,
        delivery_state TEXT NOT NULL DEFAULT 'pending'
          CHECK (delivery_state IN ('pending', 'delivered')),
        attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
        next_attempt_at TEXT NOT NULL,
        delivered_at TEXT
      ) STRICT
    `);
    this.database.run(`
      CREATE TABLE IF NOT EXISTS public_demo_verified_client_fingerprints (
        client_fingerprint TEXT PRIMARY KEY,
        first_seen_at TEXT NOT NULL
      ) STRICT
    `);
    this.database.run(`
      CREATE TABLE IF NOT EXISTS public_demo_verified_client_milestones (
        milestone_threshold INTEGER PRIMARY KEY
          CHECK (milestone_threshold > 0),
        reached_at TEXT NOT NULL,
        approximate_unique_client_count INTEGER NOT NULL
          CHECK (approximate_unique_client_count >= milestone_threshold)
      ) STRICT
    `);
  }
}
