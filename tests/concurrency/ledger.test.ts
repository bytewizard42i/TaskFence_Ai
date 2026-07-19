import { afterEach, describe, expect, test } from "bun:test";
import {
  createShoppingAction,
  createShoppingFence,
  type ActionEnvelope,
  type Fence,
} from "@taskfence/core";
import { BunSqliteTaskFenceLedger } from "@taskfence/core/sqlite-ledger";

const deterministicNow = new Date("2026-07-18T18:00:00.000Z");
const ledgersToClose: BunSqliteTaskFenceLedger[] = [];

function createTestLedger(): BunSqliteTaskFenceLedger {
  let generatedIdentifierSequence = 0;
  const ledger = new BunSqliteTaskFenceLedger({
    trustedClock: () => deterministicNow,
    generateIdentifier: () => {
      generatedIdentifierSequence += 1;
      return `test-${generatedIdentifierSequence.toString().padStart(4, "0")}`;
    },
  });
  ledgersToClose.push(ledger);
  return ledger;
}

function createDistinctShoppingAction(
  actionNumber: number,
  amountMinorUnits: string,
  overrides: Partial<ActionEnvelope> = {},
): ActionEnvelope {
  return {
    ...createShoppingAction(deterministicNow),
    actionId: `action-shopping-${actionNumber.toString().padStart(3, "0")}`,
    idempotencyKey: `idempotency-shopping-${actionNumber.toString().padStart(3, "0")}`,
    contextNonce: `context-nonce-shopping-${actionNumber.toString().padStart(3, "0")}`,
    amountMinorUnits,
    ...overrides,
  };
}

function createFenceWithLimits(
  cumulativeCapMinorUnits: string,
  maxActionCount: number,
): Fence {
  return {
    ...createShoppingFence(deterministicNow),
    cumulativeCapMinorUnits,
    maxActionCount,
  };
}

afterEach(() => {
  for (const ledger of ledgersToClose.splice(0)) {
    ledger.close();
  }
});

describe("TaskFence atomic SQLite ledger", () => {
  test("registers a Fence without granting additional authority", () => {
    const ledger = createTestLedger();
    const fence = createShoppingFence(deterministicNow);

    expect(ledger.registerFence(fence)).toEqual({
      fenceId: fence.fenceId,
      status: "active",
      cumulativeSpentMinorUnits: "0",
      cumulativeReservedMinorUnits: "0",
      settledActionCount: 0,
      reservedActionCount: 0,
    });
  });

  test("prevents competing reservations from overspending the money cap", async () => {
    const ledger = createTestLedger();
    const fence = createFenceWithLimits("2000", 5);
    ledger.registerFence(fence);

    const competingReservationResults = await Promise.all([
      Promise.resolve().then(() =>
        ledger.reserve(fence, createDistinctShoppingAction(1, "1500")),
      ),
      Promise.resolve().then(() =>
        ledger.reserve(fence, createDistinctShoppingAction(2, "1500")),
      ),
    ]);

    expect(
      competingReservationResults.filter((result) => result.kind === "reserved"),
    ).toHaveLength(1);
    expect(
      competingReservationResults.filter(
        (result) =>
          result.kind === "denied" &&
          result.reasonCode === "DENY_LEDGER_AMOUNT_CAPACITY",
      ),
    ).toHaveLength(1);
    expect(ledger.getFenceMeterSnapshot(fence.fenceId)?.cumulativeReservedMinorUnits)
      .toBe("1500");
  });

  test("prevents competing reservations from exceeding the action count", async () => {
    const ledger = createTestLedger();
    const fence = createFenceWithLimits("7500", 1);
    ledger.registerFence(fence);

    const competingReservationResults = await Promise.all([
      Promise.resolve().then(() =>
        ledger.reserve(fence, createDistinctShoppingAction(1, "500")),
      ),
      Promise.resolve().then(() =>
        ledger.reserve(fence, createDistinctShoppingAction(2, "500")),
      ),
    ]);

    expect(
      competingReservationResults.filter((result) => result.kind === "reserved"),
    ).toHaveLength(1);
    expect(
      competingReservationResults.filter(
        (result) =>
          result.kind === "denied" &&
          result.reasonCode === "DENY_LEDGER_ACTION_CAPACITY",
      ),
    ).toHaveLength(1);
  });

  test("returns the original reservation for a duplicate idempotency key", () => {
    const ledger = createTestLedger();
    const fence = createShoppingFence(deterministicNow);
    const action = createDistinctShoppingAction(1, "500");
    ledger.registerFence(fence);

    const firstResult = ledger.reserve(fence, action);
    const duplicateResult = ledger.reserve(fence, action);

    expect(firstResult.kind).toBe("reserved");
    expect(duplicateResult.kind).toBe("duplicate");
    if (firstResult.kind === "reserved" && duplicateResult.kind === "duplicate") {
      expect(duplicateResult.reservation.reservationId)
        .toBe(firstResult.reservation.reservationId);
    }
    expect(ledger.getFenceMeterSnapshot(fence.fenceId)?.reservedActionCount).toBe(1);
  });

  test("denies a consumed nonce paired with a different logical action", () => {
    const ledger = createTestLedger();
    const fence = createShoppingFence(deterministicNow);
    const firstAction = createDistinctShoppingAction(1, "500");
    const replayAction = createDistinctShoppingAction(2, "500", {
      contextNonce: firstAction.contextNonce,
    });
    ledger.registerFence(fence);
    ledger.reserve(fence, firstAction);

    const replayResult = ledger.reserve(fence, replayAction);

    expect(replayResult.kind).toBe("denied");
    if (replayResult.kind === "denied") {
      expect(replayResult.reasonCode).toBe("DENY_CONTEXT_NONCE_REPLAY");
    }
  });

  test("settles actual usage and releases unused reserved capacity", () => {
    const ledger = createTestLedger();
    const fence = createShoppingFence(deterministicNow);
    ledger.registerFence(fence);
    const reservationResult = ledger.reserve(
      fence,
      createDistinctShoppingAction(1, "1500"),
    );
    expect(reservationResult.kind).toBe("reserved");
    if (reservationResult.kind !== "reserved") {
      throw new Error("Test arrangement failed to create a reservation.");
    }

    const settledReservation = ledger.settle(
      reservationResult.reservation.reservationId,
      "1200",
    );

    expect(settledReservation.status).toBe("settled");
    expect(settledReservation.settledAmountMinorUnits).toBe("1200");
    expect(ledger.getFenceMeterSnapshot(fence.fenceId)).toMatchObject({
      cumulativeSpentMinorUnits: "1200",
      cumulativeReservedMinorUnits: "0",
      settledActionCount: 1,
      reservedActionCount: 0,
    });
  });

  test("releases a failed action without spending and never reopens its nonce", () => {
    const ledger = createTestLedger();
    const fence = createShoppingFence(deterministicNow);
    const action = createDistinctShoppingAction(1, "1500");
    ledger.registerFence(fence);
    const reservationResult = ledger.reserve(fence, action);
    if (reservationResult.kind !== "reserved") {
      throw new Error("Test arrangement failed to create a reservation.");
    }

    ledger.release(
      reservationResult.reservation.reservationId,
      "Simulated provider failed before creating an external effect.",
    );
    const replayResult = ledger.reserve(
      fence,
      createDistinctShoppingAction(2, "500", {
        contextNonce: action.contextNonce,
      }),
    );

    expect(ledger.getFenceMeterSnapshot(fence.fenceId)).toMatchObject({
      cumulativeSpentMinorUnits: "0",
      cumulativeReservedMinorUnits: "0",
      settledActionCount: 0,
      reservedActionCount: 0,
    });
    expect(replayResult.kind).toBe("denied");
  });

  test("reconciles an uncertain provider outcome through an explicit command", () => {
    const ledger = createTestLedger();
    const fence = createShoppingFence(deterministicNow);
    ledger.registerFence(fence);
    const reservationResult = ledger.reserve(
      fence,
      createDistinctShoppingAction(1, "1500"),
    );
    if (reservationResult.kind !== "reserved") {
      throw new Error("Test arrangement failed to create a reservation.");
    }

    const reconciledReservation = ledger.reconcile({
      reservationId: reservationResult.reservation.reservationId,
      disposition: "settle",
      settledAmountMinorUnits: "1400",
      reason: "The simulated provider later confirmed the external effect.",
    });

    expect(reconciledReservation.status).toBe("settled");
    expect(reconciledReservation.finalizationReason).toContain(
      "later confirmed",
    );
    expect(ledger.getFenceMeterSnapshot(fence.fenceId)?.cumulativeSpentMinorUnits)
      .toBe("1400");
  });

  test("stops new work after revocation but safely settles an in-flight reservation", () => {
    const ledger = createTestLedger();
    const fence = createShoppingFence(deterministicNow);
    ledger.registerFence(fence);
    const inFlightReservation = ledger.reserve(
      fence,
      createDistinctShoppingAction(1, "500"),
    );
    if (inFlightReservation.kind !== "reserved") {
      throw new Error("Test arrangement failed to create a reservation.");
    }

    ledger.transitionFence(fence.fenceId, "revoked");
    const newWorkResult = ledger.reserve(
      fence,
      createDistinctShoppingAction(2, "500"),
    );
    const settledInFlightReservation = ledger.settle(
      inFlightReservation.reservation.reservationId,
    );

    expect(newWorkResult.kind).toBe("denied");
    if (newWorkResult.kind === "denied") {
      expect(newWorkResult.reasonCode).toBe("DENY_LEDGER_FENCE_NOT_ACTIVE");
    }
    expect(settledInFlightReservation.status).toBe("settled");
    expect(ledger.getFenceMeterSnapshot(fence.fenceId)?.status).toBe("revoked");
  });

  test("automatically exhausts a Fence when settlement consumes its final capacity", () => {
    const ledger = createTestLedger();
    const fence = createFenceWithLimits("500", 5);
    ledger.registerFence(fence);
    const reservationResult = ledger.reserve(
      fence,
      createDistinctShoppingAction(1, "500"),
    );
    if (reservationResult.kind !== "reserved") {
      throw new Error("Test arrangement failed to create a reservation.");
    }

    ledger.settle(reservationResult.reservation.reservationId);

    expect(ledger.getFenceMeterSnapshot(fence.fenceId)?.status).toBe("exhausted");
    expect(ledger.listEvents(fence.fenceId).map((event) => event.eventType)).toEqual([
      "fence-registered",
      "reservation-created",
      "reservation-settled",
      "fence-transitioned",
    ]);
    expect(() => ledger.transitionFence(fence.fenceId, "active")).toThrow(
      "Create a new Fence version and identity instead.",
    );
  });
});
