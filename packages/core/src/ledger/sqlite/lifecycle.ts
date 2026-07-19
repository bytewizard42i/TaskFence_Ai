import {
  fenceSchema,
  transitionFenceStatus,
  type Fence,
  type FenceStatus,
} from "../../index";
import type { FenceMeterSnapshot } from "../schema";
import { SqliteEventStore } from "./event-store";
import { SqliteFenceStore } from "./fence-store";
import { hydrateAuthoritativeFence, mapFenceMeterSnapshot } from "./mappers";
import type { SqliteLedgerRuntime } from "./types";

export function registerFenceInLedger(
  runtime: SqliteLedgerRuntime,
  candidateFence: Fence,
): FenceMeterSnapshot {
  const validatedFence = fenceSchema.parse(candidateFence);
  const fenceStore = new SqliteFenceStore(runtime);
  const eventStore = new SqliteEventStore(runtime);

  return runtime.database.transaction(() => {
    const existingFence = fenceStore.read(validatedFence.fenceId);
    if (existingFence !== null) {
      const authoritativeFence = hydrateAuthoritativeFence(existingFence);
      if (JSON.stringify(authoritativeFence) !== JSON.stringify(validatedFence)) {
        throw new Error(
          `Fence ${validatedFence.fenceId} is already registered and cannot be overwritten. Create a new Fence version and identity.`,
        );
      }
      return mapFenceMeterSnapshot(existingFence, validatedFence.fenceId);
    }

    const recordedAt = runtime.readTrustedNow().toISOString();
    fenceStore.insert(validatedFence, recordedAt);
    eventStore.append({
      fenceId: validatedFence.fenceId,
      eventType: "fence-registered",
      occurredAt: recordedAt,
      evidence: { status: validatedFence.status },
    });

    return mapFenceMeterSnapshot(
      fenceStore.require(validatedFence.fenceId),
      validatedFence.fenceId,
    );
  }).immediate();
}

export function transitionFenceInLedger(
  runtime: SqliteLedgerRuntime,
  fenceId: string,
  requestedFenceStatus: FenceStatus,
): FenceMeterSnapshot {
  const fenceStore = new SqliteFenceStore(runtime);
  const eventStore = new SqliteEventStore(runtime);

  return runtime.database.transaction(() => {
    const storedFence = fenceStore.require(fenceId);
    const currentFence = hydrateAuthoritativeFence(storedFence);
    const transitionedFence = transitionFenceStatus(
      currentFence,
      requestedFenceStatus,
    );
    const occurredAt = runtime.readTrustedNow().toISOString();

    fenceStore.updateLifecycle(transitionedFence, occurredAt);
    eventStore.append({
      fenceId,
      eventType: "fence-transitioned",
      occurredAt,
      evidence: {
        fromStatus: currentFence.status,
        toStatus: requestedFenceStatus,
      },
    });

    return mapFenceMeterSnapshot(fenceStore.require(fenceId), fenceId);
  }).immediate();
}
