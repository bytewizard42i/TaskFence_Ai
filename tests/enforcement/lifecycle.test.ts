import { describe, expect, test } from "bun:test";
import {
  canTransitionFenceStatus,
  createShoppingFence,
  fenceLifecycleTransitionSchema,
  fenceStatusSchema,
  isTerminalFenceStatus,
  transitionFenceStatus,
  type FenceStatus,
} from "@taskfence/core";

const deterministicNow = new Date("2026-07-18T18:00:00.000Z");

const allFenceStatuses = fenceStatusSchema.options;

const allowedLifecycleTransitions = [
  ["draft", "active"],
  ["active", "suspended"],
  ["suspended", "active"],
  ["active", "revoked"],
  ["active", "expired"],
  ["active", "exhausted"],
  ["suspended", "revoked"],
  ["suspended", "expired"],
] as const satisfies readonly (readonly [FenceStatus, FenceStatus])[];

function isDocumentedAllowedTransition(
  currentFenceStatus: FenceStatus,
  requestedFenceStatus: FenceStatus,
): boolean {
  return allowedLifecycleTransitions.some(
    ([documentedCurrentStatus, documentedRequestedStatus]) =>
      documentedCurrentStatus === currentFenceStatus &&
      documentedRequestedStatus === requestedFenceStatus,
  );
}

describe("TaskFence lifecycle", () => {
  test("allows every transition explicitly documented by the protocol", () => {
    for (const [currentFenceStatus, requestedFenceStatus] of allowedLifecycleTransitions) {
      expect(
        canTransitionFenceStatus(currentFenceStatus, requestedFenceStatus),
      ).toBe(true);

      expect(
        fenceLifecycleTransitionSchema.safeParse({
          fromStatus: currentFenceStatus,
          toStatus: requestedFenceStatus,
        }).success,
      ).toBe(true);
    }
  });

  test("denies every status pair not documented as an allowed transition", () => {
    for (const currentFenceStatus of allFenceStatuses) {
      for (const requestedFenceStatus of allFenceStatuses) {
        if (
          isDocumentedAllowedTransition(
            currentFenceStatus,
            requestedFenceStatus,
          )
        ) {
          continue;
        }

        expect(
          canTransitionFenceStatus(currentFenceStatus, requestedFenceStatus),
        ).toBe(false);

        expect(
          fenceLifecycleTransitionSchema.safeParse({
            fromStatus: currentFenceStatus,
            toStatus: requestedFenceStatus,
          }).success,
        ).toBe(false);
      }
    }
  });

  test("treats revoked, expired, and exhausted as terminal", () => {
    expect(isTerminalFenceStatus("revoked")).toBe(true);
    expect(isTerminalFenceStatus("expired")).toBe(true);
    expect(isTerminalFenceStatus("exhausted")).toBe(true);
    expect(isTerminalFenceStatus("draft")).toBe(false);
    expect(isTerminalFenceStatus("active")).toBe(false);
    expect(isTerminalFenceStatus("suspended")).toBe(false);
  });

  test("returns a new Fence for a valid transition without mutating the source", () => {
    const activeFence = createShoppingFence(deterministicNow);

    const suspendedFence = transitionFenceStatus(activeFence, "suspended");

    expect(activeFence.status).toBe("active");
    expect(suspendedFence.status).toBe("suspended");
    expect(suspendedFence).not.toBe(activeFence);
  });

  test("requires a new Fence version and identity after a terminal state", () => {
    const revokedFence = {
      ...createShoppingFence(deterministicNow),
      status: "revoked" as const,
    };

    expect(() => transitionFenceStatus(revokedFence, "active")).toThrow(
      "Create a new Fence version and identity instead.",
    );
  });
});
