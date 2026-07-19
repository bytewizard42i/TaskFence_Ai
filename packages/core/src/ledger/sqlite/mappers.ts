import {
  TASKFENCE_SCHEMA_VERSION,
  fenceSchema,
  type Fence,
} from "../../schema";
import {
  fenceMeterSnapshotSchema,
  ledgerEventSchema,
  ledgerReservationSchema,
  type FenceMeterSnapshot,
  type LedgerEvent,
  type LedgerReservation,
} from "../schema";
import type {
  StoredEventRow,
  StoredFenceRow,
  StoredReservationRow,
} from "./types";

export function mapStoredReservation(
  storedReservation: StoredReservationRow,
): LedgerReservation {
  return ledgerReservationSchema.parse({
    schemaVersion: TASKFENCE_SCHEMA_VERSION,
    reservationId: storedReservation.reservation_id,
    fenceId: storedReservation.fence_id,
    actionId: storedReservation.action_id,
    idempotencyKey: storedReservation.idempotency_key,
    contextNonce: storedReservation.context_nonce,
    requestedAmountMinorUnits: storedReservation.requested_amount_minor_units,
    settledAmountMinorUnits:
      storedReservation.settled_amount_minor_units ?? undefined,
    reservedActionCount: storedReservation.reserved_action_count,
    status: storedReservation.status,
    reservedAt: storedReservation.reserved_at,
    finalizedAt: storedReservation.finalized_at ?? undefined,
    finalizationReason: storedReservation.finalization_reason ?? undefined,
  });
}

export function hydrateAuthoritativeFence(storedFence: StoredFenceRow): Fence {
  const originalFence = fenceSchema.parse(JSON.parse(storedFence.fence_json));

  return fenceSchema.parse({
    ...originalFence,
    status: storedFence.status,
    cumulativeSpentMinorUnits: storedFence.cumulative_spent_minor_units,
    actionCount: storedFence.settled_action_count,
  });
}

export function mapFenceMeterSnapshot(
  storedFence: StoredFenceRow,
  fenceId: string,
): FenceMeterSnapshot {
  return fenceMeterSnapshotSchema.parse({
    fenceId,
    status: storedFence.status,
    cumulativeSpentMinorUnits: storedFence.cumulative_spent_minor_units,
    cumulativeReservedMinorUnits: storedFence.cumulative_reserved_minor_units,
    settledActionCount: storedFence.settled_action_count,
    reservedActionCount: storedFence.reserved_action_count,
  });
}

export function mapStoredEvent(storedEvent: StoredEventRow): LedgerEvent {
  return ledgerEventSchema.parse({
    sequenceNumber: storedEvent.sequence_number,
    eventId: storedEvent.event_id,
    fenceId: storedEvent.fence_id,
    reservationId: storedEvent.reservation_id ?? undefined,
    eventType: storedEvent.event_type,
    occurredAt: storedEvent.occurred_at,
    evidence: JSON.parse(storedEvent.evidence_json) as unknown,
  });
}
