import type { Database } from "bun:sqlite";

export interface SqliteLedgerOptions {
  databasePath?: string;
  trustedClock?: () => Date;
  generateIdentifier?: () => string;
}

export interface SqliteLedgerRuntime {
  database: Database;
  readTrustedNow(): Date;
  generateIdentifier(): string;
}

export interface StoredFenceRow {
  fence_json: string;
  status: string;
  cumulative_cap_minor_units: string | null;
  cumulative_spent_minor_units: string;
  cumulative_reserved_minor_units: string;
  max_action_count: number | null;
  settled_action_count: number;
  reserved_action_count: number;
  expires_at: string;
}

export interface StoredReservationRow {
  reservation_id: string;
  fence_id: string;
  action_id: string;
  idempotency_key: string;
  context_nonce: string;
  requested_amount_minor_units: string;
  settled_amount_minor_units: string | null;
  reserved_action_count: number;
  status: string;
  reserved_at: string;
  finalized_at: string | null;
  finalization_reason: string | null;
}

export interface StoredEventRow {
  sequence_number: number;
  event_id: string;
  fence_id: string;
  reservation_id: string | null;
  event_type: string;
  occurred_at: string;
  evidence_json: string;
}
