import { Database } from "bun:sqlite";

function createFenceTable(database: Database): void {
  database.run(`
    CREATE TABLE IF NOT EXISTS fences (
      fence_id TEXT PRIMARY KEY,
      fence_json TEXT NOT NULL,
      status TEXT NOT NULL,
      cumulative_cap_minor_units TEXT,
      cumulative_spent_minor_units TEXT NOT NULL,
      cumulative_reserved_minor_units TEXT NOT NULL DEFAULT '0',
      max_action_count INTEGER,
      settled_action_count INTEGER NOT NULL,
      reserved_action_count INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    ) STRICT
  `);
}

function createReservationTable(database: Database): void {
  database.run(`
    CREATE TABLE IF NOT EXISTS reservations (
      reservation_id TEXT PRIMARY KEY,
      fence_id TEXT NOT NULL REFERENCES fences(fence_id),
      action_id TEXT NOT NULL,
      idempotency_key TEXT NOT NULL,
      context_nonce TEXT NOT NULL,
      requested_amount_minor_units TEXT NOT NULL,
      settled_amount_minor_units TEXT,
      reserved_action_count INTEGER NOT NULL DEFAULT 1 CHECK (reserved_action_count = 1),
      status TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'settled', 'released')),
      reserved_at TEXT NOT NULL,
      finalized_at TEXT,
      finalization_reason TEXT,
      UNIQUE (fence_id, action_id),
      UNIQUE (fence_id, idempotency_key),
      UNIQUE (fence_id, context_nonce)
    ) STRICT
  `);
}

function createEventTable(database: Database): void {
  database.run(`
    CREATE TABLE IF NOT EXISTS ledger_events (
      sequence_number INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT NOT NULL UNIQUE,
      fence_id TEXT NOT NULL REFERENCES fences(fence_id),
      reservation_id TEXT REFERENCES reservations(reservation_id),
      event_type TEXT NOT NULL,
      occurred_at TEXT NOT NULL,
      evidence_json TEXT NOT NULL
    ) STRICT
  `);
}

export function openSqliteLedgerDatabase(databasePath: string): Database {
  const database = new Database(databasePath, {
    create: true,
    readwrite: true,
    strict: true,
  });

  database.run("PRAGMA foreign_keys = ON");
  database.run("PRAGMA journal_mode = WAL");
  database.run("PRAGMA busy_timeout = 5000");

  createFenceTable(database);
  createReservationTable(database);
  createEventTable(database);

  return database;
}
