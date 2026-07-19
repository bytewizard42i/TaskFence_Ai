import { z } from "zod";
import {
  fenceStatusSchema,
  type Fence,
  type FenceStatus,
} from "./schema";

/**
 * These transitions come directly from the active TaskFence safeguards document.
 * Keeping the table explicit makes the authority lifecycle easy to audit and avoids
 * accidentally broadening it when another status is added later.
 */
const allowedNextFenceStatusesByCurrentStatus = {
  draft: ["active"],
  active: ["suspended", "revoked", "expired", "exhausted"],
  suspended: ["active", "revoked", "expired"],
  revoked: [],
  expired: [],
  exhausted: [],
} as const satisfies Record<FenceStatus, readonly FenceStatus[]>;

export const terminalFenceStatusSchema = z.enum([
  "revoked",
  "expired",
  "exhausted",
]);
export type TerminalFenceStatus = z.infer<typeof terminalFenceStatusSchema>;

export function isTerminalFenceStatus(
  candidateFenceStatus: FenceStatus,
): candidateFenceStatus is TerminalFenceStatus {
  return terminalFenceStatusSchema.safeParse(candidateFenceStatus).success;
}

export function canTransitionFenceStatus(
  currentFenceStatus: FenceStatus,
  requestedFenceStatus: FenceStatus,
): boolean {
  const allowedNextFenceStatuses: readonly FenceStatus[] =
    allowedNextFenceStatusesByCurrentStatus[currentFenceStatus];

  return allowedNextFenceStatuses.includes(requestedFenceStatus);
}

/**
 * This schema validates lifecycle commands arriving through future HTTP, MCP, or
 * storage adapters. A well-formed pair is still rejected if the protocol does not
 * permit that transition.
 */
export const fenceLifecycleTransitionSchema = z
  .object({
    fromStatus: fenceStatusSchema,
    toStatus: fenceStatusSchema,
  })
  .superRefine((candidateTransition, refinementContext) => {
    if (
      !canTransitionFenceStatus(
        candidateTransition.fromStatus,
        candidateTransition.toStatus,
      )
    ) {
      const transitionRequiresNewFenceVersion = isTerminalFenceStatus(
        candidateTransition.fromStatus,
      );

      refinementContext.addIssue({
        code: "custom",
        path: ["toStatus"],
        message: transitionRequiresNewFenceVersion
          ? `Fence status ${candidateTransition.fromStatus} is terminal. Create a new Fence version and identity instead.`
          : `Fence status cannot transition from ${candidateTransition.fromStatus} to ${candidateTransition.toStatus}.`,
      });
    }
  });
export type FenceLifecycleTransition = z.infer<
  typeof fenceLifecycleTransitionSchema
>;

/**
 * Applies a valid transition without mutating the caller's Fence object. Persistence,
 * append-only lifecycle events, and signed receipts belong to the broker transaction
 * boundary, which will call this pure protocol function before committing state.
 */
export function transitionFenceStatus(
  currentFence: Fence,
  requestedFenceStatus: FenceStatus,
): Fence {
  const candidateTransition = fenceLifecycleTransitionSchema.safeParse({
    fromStatus: currentFence.status,
    toStatus: requestedFenceStatus,
  });

  if (!candidateTransition.success) {
    const lifecycleFailureMessage =
      candidateTransition.error.issues[0]?.message ??
      "The requested Fence lifecycle transition is invalid.";

    throw new Error(lifecycleFailureMessage);
  }

  return {
    ...currentFence,
    status: requestedFenceStatus,
  };
}
