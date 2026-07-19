import {
  type LedgerEvent,
  type LedgerEventType,
} from "../schema";
import { mapStoredEvent } from "./mappers";
import type { SqliteLedgerRuntime, StoredEventRow } from "./types";

export interface AppendLedgerEventInput {
  fenceId: string;
  reservationId?: string;
  eventType: LedgerEventType;
  occurredAt: string;
  evidence: Record<string, string>;
}

export class SqliteEventStore {
  constructor(private readonly runtime: SqliteLedgerRuntime) {}

  append(event: AppendLedgerEventInput): void {
    this.runtime.database
      .query<unknown, [string, string, string | null, string, string, string]>(`
        INSERT INTO ledger_events (
          event_id,
          fence_id,
          reservation_id,
          event_type,
          occurred_at,
          evidence_json
        ) VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(
        `event-${this.runtime.generateIdentifier()}`,
        event.fenceId,
        event.reservationId ?? null,
        event.eventType,
        event.occurredAt,
        JSON.stringify(event.evidence),
      );
  }

  listForFence(fenceId: string): LedgerEvent[] {
    return this.runtime.database
      .query<StoredEventRow, [string]>(`
        SELECT
          sequence_number,
          event_id,
          fence_id,
          reservation_id,
          event_type,
          occurred_at,
          evidence_json
        FROM ledger_events
        WHERE fence_id = ?
        ORDER BY sequence_number ASC
      `)
      .all(fenceId)
      .map(mapStoredEvent);
  }
}
