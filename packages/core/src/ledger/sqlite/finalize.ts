import { type Fence, type FenceStatus } from "../../schema";
import type { LedgerReservation } from "../schema";
import { SqliteEventStore } from "./event-store";
import { SqliteFenceStore } from "./fence-store";
import { hydrateAuthoritativeFence, mapStoredReservation } from "./mappers";
import { SqliteReservationStore } from "./reservation-store";
import type { SqliteLedgerRuntime } from "./types";

export function finalizeFenceReservation(
  runtime: SqliteLedgerRuntime,
  reservationId: string,
  finalStatus: "settled" | "released",
  finalizationReason: string,
  requestedSettlementAmountMinorUnits?: string,
): LedgerReservation {
  const fenceStore = new SqliteFenceStore(runtime);
  const reservationStore = new SqliteReservationStore(runtime);
  const eventStore = new SqliteEventStore(runtime);

  return runtime.database.transaction(() => {
    const finalizedAt = runtime.readTrustedNow().toISOString();
    const storedReservation = reservationStore.require(reservationId);

    if (storedReservation.status !== "reserved") {
      return mapStoredReservation(storedReservation);
    }

    const storedFence = fenceStore.require(storedReservation.fence_id);
    const reservedAmountMinorUnits = BigInt(
      storedReservation.requested_amount_minor_units,
    );
    const settlementAmountMinorUnits =
      finalStatus === "settled"
        ? BigInt(
            requestedSettlementAmountMinorUnits ??
              storedReservation.requested_amount_minor_units,
          )
        : 0n;

    if (settlementAmountMinorUnits < 0n) {
      throw new Error("The settled amount cannot be negative.");
    }
    if (settlementAmountMinorUnits > reservedAmountMinorUnits) {
      throw new Error(
        "The settled amount cannot exceed the amount reserved before provider execution.",
      );
    }

    const updatedReservedAmountMinorUnits =
      BigInt(storedFence.cumulative_reserved_minor_units) -
      reservedAmountMinorUnits;
    const updatedReservedActionCount = storedFence.reserved_action_count - 1;
    if (
      updatedReservedAmountMinorUnits < 0n ||
      updatedReservedActionCount < 0
    ) {
      throw new Error(
        "The authoritative reservation counters are inconsistent. Reconciliation must stop closed.",
      );
    }

    const updatedSpentAmountMinorUnits =
      BigInt(storedFence.cumulative_spent_minor_units) +
      settlementAmountMinorUnits;
    const updatedSettledActionCount =
      storedFence.settled_action_count + (finalStatus === "settled" ? 1 : 0);
    const moneyCapacityIsExhausted =
      storedFence.cumulative_cap_minor_units !== null &&
      updatedSpentAmountMinorUnits >= BigInt(storedFence.cumulative_cap_minor_units);
    const actionCapacityIsExhausted =
      storedFence.max_action_count !== null &&
      updatedSettledActionCount >= storedFence.max_action_count;

    let resultingFenceStatus = storedFence.status as FenceStatus;
    if (
      finalStatus === "settled" &&
      resultingFenceStatus === "active" &&
      (moneyCapacityIsExhausted || actionCapacityIsExhausted)
    ) {
      resultingFenceStatus = "exhausted";
    }

    const updatedFence: Fence = {
      ...hydrateAuthoritativeFence(storedFence),
      status: resultingFenceStatus,
      cumulativeSpentMinorUnits: updatedSpentAmountMinorUnits.toString(),
      actionCount: updatedSettledActionCount,
    };

    reservationStore.finalize({
      reservationId,
      finalStatus,
      settledAmountMinorUnits:
        finalStatus === "settled" ? settlementAmountMinorUnits.toString() : null,
      finalizedAt,
      finalizationReason,
    });
    fenceStore.updateAfterFinalization({
      fence: updatedFence,
      cumulativeReservedMinorUnits: updatedReservedAmountMinorUnits.toString(),
      reservedActionCount: updatedReservedActionCount,
      updatedAt: finalizedAt,
    });
    eventStore.append({
      fenceId: storedReservation.fence_id,
      reservationId,
      eventType:
        finalStatus === "settled"
          ? "reservation-settled"
          : "reservation-released",
      occurredAt: finalizedAt,
      evidence: {
        finalizationReason,
        settledAmountMinorUnits: settlementAmountMinorUnits.toString(),
      },
    });

    if (resultingFenceStatus === "exhausted" && storedFence.status !== "exhausted") {
      eventStore.append({
        fenceId: storedReservation.fence_id,
        eventType: "fence-transitioned",
        occurredAt: finalizedAt,
        evidence: {
          fromStatus: storedFence.status,
          toStatus: "exhausted",
          reason: moneyCapacityIsExhausted
            ? "money-capacity-exhausted"
            : "action-capacity-exhausted",
        },
      });
    }

    return mapStoredReservation(reservationStore.require(reservationId));
  }).immediate();
}
