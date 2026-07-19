import {
  actionEnvelopeSchema,
  evaluateAction,
  fenceSchema,
  type ActionEnvelope,
  type Fence,
} from "../../index";
import type {
  LedgerReservationDenialReasonCode,
  LedgerReservationResult,
} from "../schema";
import { SqliteEventStore } from "./event-store";
import { SqliteFenceStore } from "./fence-store";
import { hydrateAuthoritativeFence, mapStoredReservation } from "./mappers";
import { SqliteReservationStore } from "./reservation-store";
import type { SqliteLedgerRuntime, StoredFenceRow } from "./types";

function denyReservation(
  reasonCode: LedgerReservationDenialReasonCode,
  humanReason: string,
): LedgerReservationResult {
  return { kind: "denied", reasonCode, humanReason };
}

function checkDynamicCapacity(
  storedFence: StoredFenceRow,
  requestedAmountMinorUnits: bigint,
): LedgerReservationResult | null {
  const cumulativeSpentMinorUnits = BigInt(
    storedFence.cumulative_spent_minor_units,
  );
  const cumulativeReservedMinorUnits = BigInt(
    storedFence.cumulative_reserved_minor_units,
  );

  if (storedFence.cumulative_cap_minor_units !== null) {
    const totalCapacityAfterReservation =
      cumulativeSpentMinorUnits +
      cumulativeReservedMinorUnits +
      requestedAmountMinorUnits;

    if (
      totalCapacityAfterReservation >
      BigInt(storedFence.cumulative_cap_minor_units)
    ) {
      return denyReservation(
        "DENY_LEDGER_AMOUNT_CAPACITY",
        "Another settled or pending action has consumed the remaining money capacity.",
      );
    }
  }

  if (
    storedFence.max_action_count !== null &&
    storedFence.settled_action_count + storedFence.reserved_action_count + 1 >
      storedFence.max_action_count
  ) {
    return denyReservation(
      "DENY_LEDGER_ACTION_CAPACITY",
      "Another settled or pending action has consumed the remaining action capacity.",
    );
  }

  return null;
}

export function reserveFenceCapacity(
  runtime: SqliteLedgerRuntime,
  candidateFence: Fence,
  candidateAction: ActionEnvelope,
): LedgerReservationResult {
  const parsedFence = fenceSchema.safeParse(candidateFence);
  const parsedAction = actionEnvelopeSchema.safeParse(candidateAction);

  if (!parsedFence.success || !parsedAction.success) {
    return denyReservation(
      "DENY_LEDGER_INVALID_INPUT",
      "The Fence or action failed validation before capacity could be reserved.",
    );
  }

  if (parsedFence.data.fenceId !== parsedAction.data.fenceId) {
    return denyReservation(
      "DENY_LEDGER_INVALID_INPUT",
      "The action cannot reserve capacity from a different Fence.",
    );
  }

  const fenceStore = new SqliteFenceStore(runtime);
  const reservationStore = new SqliteReservationStore(runtime);
  const eventStore = new SqliteEventStore(runtime);

  return runtime.database.transaction((): LedgerReservationResult => {
    const trustedNow = runtime.readTrustedNow();
    const storedFence = fenceStore.read(parsedFence.data.fenceId);

    if (storedFence === null) {
      return denyReservation(
        "DENY_LEDGER_FENCE_NOT_FOUND",
        `Fence ${parsedFence.data.fenceId} is not registered in the authoritative ledger.`,
      );
    }

    /*
     * The same idempotency key returns the original logical reservation. The
     * same nonce paired with a different key is handled later as a replay.
     */
    const idempotentReservation = reservationStore.readByIdempotencyKey(
      parsedAction.data.fenceId,
      parsedAction.data.idempotencyKey,
    );
    if (idempotentReservation !== null) {
      return {
        kind: "duplicate",
        reservation: mapStoredReservation(idempotentReservation),
      };
    }

    if (
      reservationStore.readByActionId(
        parsedAction.data.fenceId,
        parsedAction.data.actionId,
      ) !== null
    ) {
      return denyReservation(
        "DENY_LEDGER_INVALID_INPUT",
        "The action ID was already used with a different idempotency key.",
      );
    }

    if (
      reservationStore.readByContextNonce(
        parsedAction.data.fenceId,
        parsedAction.data.contextNonce,
      ) !== null
    ) {
      return denyReservation(
        "DENY_CONTEXT_NONCE_REPLAY",
        "The one-time context nonce has already been consumed.",
      );
    }

    const authoritativeFence = hydrateAuthoritativeFence(storedFence);
    const staticDecision = evaluateAction(authoritativeFence, parsedAction.data, {
      now: trustedNow,
    });

    if (staticDecision.kind !== "allow") {
      if (authoritativeFence.status !== "active") {
        return denyReservation(
          "DENY_LEDGER_FENCE_NOT_ACTIVE",
          staticDecision.humanReason,
        );
      }

      if (trustedNow.getTime() >= Date.parse(authoritativeFence.expiresAt)) {
        return denyReservation(
          "DENY_LEDGER_FENCE_EXPIRED",
          staticDecision.humanReason,
        );
      }

      return denyReservation(
        "DENY_LEDGER_INVALID_INPUT",
        `Static TaskFence policy denied the reservation: ${staticDecision.humanReason}`,
      );
    }

    const requestedAmountMinorUnits = BigInt(
      parsedAction.data.amountMinorUnits ?? "0",
    );
    const dynamicCapacityDenial = checkDynamicCapacity(
      storedFence,
      requestedAmountMinorUnits,
    );
    if (dynamicCapacityDenial !== null) {
      return dynamicCapacityDenial;
    }

    const reservationId = `reservation-${runtime.generateIdentifier()}`;
    const reservedAt = trustedNow.toISOString();
    const updatedReservedAmountMinorUnits =
      BigInt(storedFence.cumulative_reserved_minor_units) +
      requestedAmountMinorUnits;

    reservationStore.insert({
      reservationId,
      fenceId: parsedAction.data.fenceId,
      actionId: parsedAction.data.actionId,
      idempotencyKey: parsedAction.data.idempotencyKey,
      contextNonce: parsedAction.data.contextNonce,
      requestedAmountMinorUnits: requestedAmountMinorUnits.toString(),
      reservedAt,
    });
    fenceStore.updateReservationCounters(
      parsedAction.data.fenceId,
      updatedReservedAmountMinorUnits.toString(),
      1,
      reservedAt,
    );
    eventStore.append({
      fenceId: parsedAction.data.fenceId,
      reservationId,
      eventType: "reservation-created",
      occurredAt: reservedAt,
      evidence: {
        actionId: parsedAction.data.actionId,
        requestedAmountMinorUnits: requestedAmountMinorUnits.toString(),
      },
    });

    return {
      kind: "reserved",
      reservation: mapStoredReservation(reservationStore.require(reservationId)),
    };
  }).immediate();
}
