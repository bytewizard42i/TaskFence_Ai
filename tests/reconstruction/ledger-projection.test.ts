import { describe, expect, test } from "bun:test";
import {
  createShoppingAction,
  createShoppingFence,
  reconstructFenceMeterSnapshot,
  type LedgerEvent,
} from "@taskfence/core";
import { BunSqliteTaskFenceLedger } from "@taskfence/core/sqlite-ledger";

const RECONSTRUCTION_TIME = new Date("2026-07-18T22:00:00.000Z");

describe("TaskFence ledger reconstruction", () => {
  test("rebuilds the same meter snapshot as the authoritative SQLite ledger", () => {
    const ledger = new BunSqliteTaskFenceLedger({
      trustedClock: () => RECONSTRUCTION_TIME,
      generateIdentifier: (() => {
        let identifierCounter = 0;
        return () => `reconstruction-${++identifierCounter}`;
      })(),
    });

    try {
      const fence = createShoppingFence(RECONSTRUCTION_TIME);
      const action = createShoppingAction(RECONSTRUCTION_TIME);
      ledger.registerFence(fence);
      const reservationResult = ledger.reserve(fence, action);
      expect(reservationResult.kind).toBe("reserved");
      if (reservationResult.kind !== "reserved") {
        throw new Error("The reconstruction fixture failed to reserve capacity.");
      }
      ledger.settle(reservationResult.reservation.reservationId, "1500");
      ledger.transitionFence(fence.fenceId, "revoked");

      const authoritativeSnapshot = ledger.getFenceMeterSnapshot(fence.fenceId);
      const reconstructedSnapshot = reconstructFenceMeterSnapshot(
        fence.fenceId,
        ledger.listEvents(fence.fenceId),
      );

      expect(reconstructedSnapshot).toEqual(authoritativeSnapshot);
    } finally {
      ledger.close();
    }
  });

  test("rejects a tampered settlement that exceeds the recorded reservation", () => {
    const ledger = new BunSqliteTaskFenceLedger({
      trustedClock: () => RECONSTRUCTION_TIME,
    });

    try {
      const fence = createShoppingFence(RECONSTRUCTION_TIME);
      const action = createShoppingAction(RECONSTRUCTION_TIME);
      ledger.registerFence(fence);
      const reservationResult = ledger.reserve(fence, action);
      if (reservationResult.kind !== "reserved") {
        throw new Error("The reconstruction fixture failed to reserve capacity.");
      }
      ledger.settle(reservationResult.reservation.reservationId, "1500");
      const tamperedEvents: LedgerEvent[] = ledger
        .listEvents(fence.fenceId)
        .map((event) =>
          event.eventType === "reservation-settled"
            ? {
                ...event,
                evidence: {
                  ...event.evidence,
                  settledAmountMinorUnits: "999999",
                },
              }
            : event,
        );

      expect(() =>
        reconstructFenceMeterSnapshot(fence.fenceId, tamperedEvents),
      ).toThrow("exceeds its reservation");
    } finally {
      ledger.close();
    }
  });
});
