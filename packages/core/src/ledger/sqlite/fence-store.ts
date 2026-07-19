import type { Fence } from "../../schema";
import type { SqliteLedgerRuntime, StoredFenceRow } from "./types";

export class SqliteFenceStore {
  constructor(private readonly runtime: SqliteLedgerRuntime) {}

  read(fenceId: string): StoredFenceRow | null {
    return this.runtime.database
      .query<StoredFenceRow, [string]>(`
        SELECT
          fence_json,
          status,
          cumulative_cap_minor_units,
          cumulative_spent_minor_units,
          cumulative_reserved_minor_units,
          max_action_count,
          settled_action_count,
          reserved_action_count,
          expires_at
        FROM fences
        WHERE fence_id = ?
      `)
      .get(fenceId);
  }

  require(fenceId: string): StoredFenceRow {
    const storedFence = this.read(fenceId);

    if (storedFence === null) {
      throw new Error(`Fence ${fenceId} was not found in the authoritative ledger.`);
    }

    return storedFence;
  }

  insert(fence: Fence, recordedAt: string): void {
    this.runtime.database
      .query<unknown, [string, string, string, string | null, string, number | null, number, string, string]>(`
        INSERT INTO fences (
          fence_id,
          fence_json,
          status,
          cumulative_cap_minor_units,
          cumulative_spent_minor_units,
          max_action_count,
          settled_action_count,
          expires_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        fence.fenceId,
        JSON.stringify(fence),
        fence.status,
        fence.cumulativeCapMinorUnits ?? null,
        fence.cumulativeSpentMinorUnits,
        fence.maxActionCount ?? null,
        fence.actionCount,
        fence.expiresAt,
        recordedAt,
      );
  }

  updateReservationCounters(
    fenceId: string,
    cumulativeReservedMinorUnits: string,
    reservedActionCountDelta: 1 | -1,
    updatedAt: string,
  ): void {
    this.runtime.database
      .query<unknown, [string, number, string, string]>(`
        UPDATE fences
        SET cumulative_reserved_minor_units = ?,
            reserved_action_count = reserved_action_count + ?,
            updated_at = ?
        WHERE fence_id = ?
      `)
      .run(
        cumulativeReservedMinorUnits,
        reservedActionCountDelta,
        updatedAt,
        fenceId,
      );
  }

  updateAfterFinalization(input: {
    fence: Fence;
    cumulativeReservedMinorUnits: string;
    reservedActionCount: number;
    updatedAt: string;
  }): void {
    this.runtime.database
      .query<unknown, [string, string, string, string, number, number, string, string]>(`
        UPDATE fences
        SET fence_json = ?,
            status = ?,
            cumulative_spent_minor_units = ?,
            cumulative_reserved_minor_units = ?,
            settled_action_count = ?,
            reserved_action_count = ?,
            updated_at = ?
        WHERE fence_id = ?
      `)
      .run(
        JSON.stringify(input.fence),
        input.fence.status,
        input.fence.cumulativeSpentMinorUnits,
        input.cumulativeReservedMinorUnits,
        input.fence.actionCount,
        input.reservedActionCount,
        input.updatedAt,
        input.fence.fenceId,
      );
  }

  updateLifecycle(fence: Fence, updatedAt: string): void {
    this.runtime.database
      .query<unknown, [string, string, string, string]>(`
        UPDATE fences
        SET fence_json = ?, status = ?, updated_at = ?
        WHERE fence_id = ?
      `)
      .run(JSON.stringify(fence), fence.status, updatedAt, fence.fenceId);
  }
}
