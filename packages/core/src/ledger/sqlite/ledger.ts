import type { Database } from "bun:sqlite";
import type {
  ActionEnvelope,
  Fence,
  FenceStatus,
} from "../../schema";
import type {
  FenceMeterSnapshot,
  LedgerEvent,
  LedgerReconciliationCommand,
  LedgerReservation,
  LedgerReservationResult,
} from "../schema";
import { ledgerReconciliationCommandSchema } from "../schema";
import { openSqliteLedgerDatabase } from "./database";
import { SqliteEventStore } from "./event-store";
import { SqliteFenceStore } from "./fence-store";
import { finalizeFenceReservation } from "./finalize";
import {
  registerFenceInLedger,
  transitionFenceInLedger,
} from "./lifecycle";
import { mapFenceMeterSnapshot, mapStoredReservation } from "./mappers";
import { reserveFenceCapacity } from "./reserve";
import { SqliteReservationStore } from "./reservation-store";
import type { SqliteLedgerOptions, SqliteLedgerRuntime } from "./types";

/**
 * Small public facade over the modular SQLite stores and operations. Consumers
 * do not need to know table details, while each enforcement concern remains in
 * its own focused file for testing and troubleshooting.
 */
export class BunSqliteTaskFenceLedger implements SqliteLedgerRuntime {
  readonly database: Database;
  private readonly trustedClock: () => Date;
  private readonly identifierFactory: () => string;

  constructor(options: SqliteLedgerOptions = {}) {
    this.database = openSqliteLedgerDatabase(
      options.databasePath ?? ":memory:",
    );
    this.trustedClock = options.trustedClock ?? (() => new Date());
    this.identifierFactory =
      options.generateIdentifier ?? (() => crypto.randomUUID());
  }

  close(): void {
    this.database.close();
  }

  readTrustedNow(): Date {
    const trustedNow = this.trustedClock();
    if (!Number.isFinite(trustedNow.getTime())) {
      throw new Error("The trusted ledger clock returned an invalid time.");
    }
    return trustedNow;
  }

  generateIdentifier(): string {
    return this.identifierFactory();
  }

  registerFence(fence: Fence): FenceMeterSnapshot {
    return registerFenceInLedger(this, fence);
  }

  reserve(fence: Fence, action: ActionEnvelope): LedgerReservationResult {
    return reserveFenceCapacity(this, fence, action);
  }

  settle(
    reservationId: string,
    settledAmountMinorUnits?: string,
  ): LedgerReservation {
    return finalizeFenceReservation(
      this,
      reservationId,
      "settled",
      "Provider execution completed and verified.",
      settledAmountMinorUnits,
    );
  }

  release(reservationId: string, finalizationReason: string): LedgerReservation {
    if (finalizationReason.trim().length === 0) {
      throw new Error("A release reason is required for the append-only evidence log.");
    }
    return finalizeFenceReservation(
      this,
      reservationId,
      "released",
      finalizationReason,
    );
  }

  reconcile(command: LedgerReconciliationCommand): LedgerReservation {
    const validatedCommand = ledgerReconciliationCommandSchema.parse(command);

    if (validatedCommand.disposition === "settle") {
      return finalizeFenceReservation(
        this,
        validatedCommand.reservationId,
        "settled",
        validatedCommand.reason,
        validatedCommand.settledAmountMinorUnits,
      );
    }

    return finalizeFenceReservation(
      this,
      validatedCommand.reservationId,
      "released",
      validatedCommand.reason,
    );
  }

  transitionFence(
    fenceId: string,
    requestedFenceStatus: FenceStatus,
  ): FenceMeterSnapshot {
    return transitionFenceInLedger(this, fenceId, requestedFenceStatus);
  }

  getFenceMeterSnapshot(fenceId: string): FenceMeterSnapshot | null {
    const storedFence = new SqliteFenceStore(this).read(fenceId);
    return storedFence === null
      ? null
      : mapFenceMeterSnapshot(storedFence, fenceId);
  }

  getReservation(reservationId: string): LedgerReservation | null {
    const storedReservation = new SqliteReservationStore(this).read(reservationId);
    return storedReservation === null
      ? null
      : mapStoredReservation(storedReservation);
  }

  listEvents(fenceId: string): LedgerEvent[] {
    return new SqliteEventStore(this).listForFence(fenceId);
  }
}
