import type { SqliteLedgerRuntime, StoredReservationRow } from "./types";

export class SqliteReservationStore {
  constructor(private readonly runtime: SqliteLedgerRuntime) {}

  insert(input: {
    reservationId: string;
    fenceId: string;
    actionId: string;
    idempotencyKey: string;
    contextNonce: string;
    requestedAmountMinorUnits: string;
    reservedAt: string;
  }): void {
    this.runtime.database
      .query<unknown, [string, string, string, string, string, string, string]>(`
        INSERT INTO reservations (
          reservation_id,
          fence_id,
          action_id,
          idempotency_key,
          context_nonce,
          requested_amount_minor_units,
          reserved_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        input.reservationId,
        input.fenceId,
        input.actionId,
        input.idempotencyKey,
        input.contextNonce,
        input.requestedAmountMinorUnits,
        input.reservedAt,
      );
  }

  finalize(input: {
    reservationId: string;
    finalStatus: "settled" | "released";
    settledAmountMinorUnits: string | null;
    finalizedAt: string;
    finalizationReason: string;
  }): void {
    this.runtime.database
      .query<unknown, [string, string | null, string, string, string]>(`
        UPDATE reservations
        SET status = ?,
            settled_amount_minor_units = ?,
            finalized_at = ?,
            finalization_reason = ?
        WHERE reservation_id = ?
      `)
      .run(
        input.finalStatus,
        input.settledAmountMinorUnits,
        input.finalizedAt,
        input.finalizationReason,
        input.reservationId,
      );
  }

  read(reservationId: string): StoredReservationRow | null {
    return this.runtime.database
      .query<StoredReservationRow, [string]>(
        "SELECT * FROM reservations WHERE reservation_id = ?",
      )
      .get(reservationId);
  }

  require(reservationId: string): StoredReservationRow {
    const storedReservation = this.read(reservationId);

    if (storedReservation === null) {
      throw new Error(`Reservation ${reservationId} was not found.`);
    }

    return storedReservation;
  }

  readByIdempotencyKey(
    fenceId: string,
    idempotencyKey: string,
  ): StoredReservationRow | null {
    return this.runtime.database
      .query<StoredReservationRow, [string, string]>(`
        SELECT * FROM reservations
        WHERE fence_id = ? AND idempotency_key = ?
      `)
      .get(fenceId, idempotencyKey);
  }

  readByActionId(
    fenceId: string,
    actionId: string,
  ): StoredReservationRow | null {
    return this.runtime.database
      .query<StoredReservationRow, [string, string]>(`
        SELECT * FROM reservations
        WHERE fence_id = ? AND action_id = ?
      `)
      .get(fenceId, actionId);
  }

  readByContextNonce(
    fenceId: string,
    contextNonce: string,
  ): StoredReservationRow | null {
    return this.runtime.database
      .query<StoredReservationRow, [string, string]>(`
        SELECT * FROM reservations
        WHERE fence_id = ? AND context_nonce = ?
      `)
      .get(fenceId, contextNonce);
  }
}
