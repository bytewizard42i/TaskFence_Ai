import { canTransitionFenceStatus } from "../lifecycle";
import {
  fenceStatusSchema,
  nonNegativeIntegerStringSchema,
  type FenceStatus,
} from "../schema";
import {
  fenceMeterSnapshotSchema,
  ledgerEventSchema,
  type FenceMeterSnapshot,
  type LedgerEvent,
} from "./schema";

interface ReconstructedReservation {
  requestedAmountMinorUnits: bigint;
  finalized: boolean;
}

function requireEvidenceValue(
  event: LedgerEvent,
  propertyName: string,
): string {
  const evidenceValue = event.evidence[propertyName];
  if (evidenceValue === undefined) {
    throw new Error(
      `Ledger event ${event.eventId} is missing evidence field ${propertyName}.`,
    );
  }
  return evidenceValue;
}

function requireNonNegativeAmount(
  event: LedgerEvent,
  propertyName: string,
): bigint {
  const candidateAmount = requireEvidenceValue(event, propertyName);
  if (!nonNegativeIntegerStringSchema.safeParse(candidateAmount).success) {
    throw new Error(
      `Ledger event ${event.eventId} contains an invalid ${propertyName}.`,
    );
  }
  return BigInt(candidateAmount);
}

/**
 * Rebuilds the public metering projection from the append-only event stream.
 * This function intentionally accepts no cache or database counter values, so
 * comparison with live state can detect drift or tampering.
 */
export function reconstructFenceMeterSnapshot(
  fenceId: string,
  candidateEvents: readonly unknown[],
): FenceMeterSnapshot {
  if (candidateEvents.length === 0) {
    throw new Error("A Fence projection cannot be reconstructed from no events.");
  }

  const events = candidateEvents.map((candidateEvent) =>
    ledgerEventSchema.parse(candidateEvent),
  );
  const seenEventIdentifiers = new Set<string>();
  const reservations = new Map<string, ReconstructedReservation>();
  let previousSequenceNumber = 0;
  let fenceStatus: FenceStatus | undefined;
  let cumulativeSpentMinorUnits = 0n;
  let cumulativeReservedMinorUnits = 0n;
  let settledActionCount = 0;
  let reservedActionCount = 0;

  for (const event of events) {
    if (event.fenceId !== fenceId) {
      throw new Error("The event stream contains an event for a different Fence.");
    }
    if (event.sequenceNumber <= previousSequenceNumber) {
      throw new Error("Ledger event sequence numbers must increase strictly.");
    }
    previousSequenceNumber = event.sequenceNumber;
    if (seenEventIdentifiers.has(event.eventId)) {
      throw new Error(`Ledger event ${event.eventId} appears more than once.`);
    }
    seenEventIdentifiers.add(event.eventId);

    if (event.eventType === "fence-registered") {
      if (fenceStatus !== undefined) {
        throw new Error("A Fence event stream can contain only one registration.");
      }
      fenceStatus = fenceStatusSchema.parse(
        requireEvidenceValue(event, "status"),
      );
      continue;
    }

    if (fenceStatus === undefined) {
      throw new Error("The Fence registration event must precede every other event.");
    }

    if (event.eventType === "fence-transitioned") {
      const recordedFromStatus = fenceStatusSchema.parse(
        requireEvidenceValue(event, "fromStatus"),
      );
      const recordedToStatus = fenceStatusSchema.parse(
        requireEvidenceValue(event, "toStatus"),
      );
      if (recordedFromStatus !== fenceStatus) {
        throw new Error("A lifecycle event does not match reconstructed Fence state.");
      }
      if (!canTransitionFenceStatus(recordedFromStatus, recordedToStatus)) {
        throw new Error(
          `The event stream contains an invalid transition from ${recordedFromStatus} to ${recordedToStatus}.`,
        );
      }
      fenceStatus = recordedToStatus;
      continue;
    }

    const reservationId = event.reservationId;
    if (reservationId === undefined) {
      throw new Error(
        `Reservation event ${event.eventId} has no reservation identifier.`,
      );
    }

    if (event.eventType === "reservation-created") {
      if (reservations.has(reservationId)) {
        throw new Error(`Reservation ${reservationId} was created more than once.`);
      }
      const requestedAmountMinorUnits = requireNonNegativeAmount(
        event,
        "requestedAmountMinorUnits",
      );
      reservations.set(reservationId, {
        requestedAmountMinorUnits,
        finalized: false,
      });
      cumulativeReservedMinorUnits += requestedAmountMinorUnits;
      reservedActionCount += 1;
      continue;
    }

    const reservation = reservations.get(reservationId);
    if (reservation === undefined || reservation.finalized) {
      throw new Error(
        `Reservation ${reservationId} is missing or was already finalized.`,
      );
    }
    reservation.finalized = true;
    cumulativeReservedMinorUnits -= reservation.requestedAmountMinorUnits;
    reservedActionCount -= 1;

    if (event.eventType === "reservation-settled") {
      const settledAmountMinorUnits = requireNonNegativeAmount(
        event,
        "settledAmountMinorUnits",
      );
      if (settledAmountMinorUnits > reservation.requestedAmountMinorUnits) {
        throw new Error("A reconstructed settlement exceeds its reservation.");
      }
      cumulativeSpentMinorUnits += settledAmountMinorUnits;
      settledActionCount += 1;
    }

    if (cumulativeReservedMinorUnits < 0n || reservedActionCount < 0) {
      throw new Error("The event stream reconstructs impossible negative capacity.");
    }
  }

  if (fenceStatus === undefined) {
    throw new Error("The event stream does not contain a Fence registration.");
  }

  return fenceMeterSnapshotSchema.parse({
    fenceId,
    status: fenceStatus,
    cumulativeSpentMinorUnits: cumulativeSpentMinorUnits.toString(),
    cumulativeReservedMinorUnits: cumulativeReservedMinorUnits.toString(),
    settledActionCount,
    reservedActionCount,
  });
}
