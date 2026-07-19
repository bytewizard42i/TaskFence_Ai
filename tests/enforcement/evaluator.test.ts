import { describe, expect, test } from "bun:test";
import {
  createShoppingAction,
  createShoppingFence,
  evaluateAction,
  type ActionEnvelope,
  type Fence,
} from "@taskfence/core";

const deterministicNow = new Date("2026-07-18T18:00:00.000Z");

function arrangeShoppingScenario(): {
  fence: Fence;
  action: ActionEnvelope;
} {
  return {
    fence: createShoppingFence(deterministicNow),
    action: createShoppingAction(deterministicNow),
  };
}

describe("TaskFence deterministic enforcement", () => {
  test("allows an in-scope action within every activated limit", () => {
    const { fence, action } = arrangeShoppingScenario();

    expect(evaluateAction(fence, action, { now: deterministicNow })).toEqual({
      kind: "allow",
      reasonCode: "ALLOW_WITHIN_FENCE",
      humanReason: "The action is inside the active fence and all configured limits.",
    });
  });

  test("denies an amount above the per-action cap", () => {
    const { fence, action } = arrangeShoppingScenario();
    const oversizedAction = { ...action, amountMinorUnits: "2501" };

    expect(evaluateAction(fence, oversizedAction, { now: deterministicNow }).reasonCode)
      .toBe("DENY_PER_ACTION_CAP");
  });

  test("denies an amount above the remaining cumulative budget", () => {
    const { fence, action } = arrangeShoppingScenario();
    const nearlyExhaustedFence = {
      ...fence,
      cumulativeSpentMinorUnits: "7000",
    };
    const finalAction = { ...action, amountMinorUnits: "501" };

    expect(
      evaluateAction(nearlyExhaustedFence, finalAction, { now: deterministicNow })
        .reasonCode,
    ).toBe("DENY_CUMULATIVE_CAP");
  });

  test("denies an exact scope that was never delegated", () => {
    const { fence, action } = arrangeShoppingScenario();
    const outOfScopeAction = { ...action, scope: "net:call:unapproved.example" };

    expect(evaluateAction(fence, outOfScopeAction, { now: deterministicNow }).reasonCode)
      .toBe("DENY_SCOPE_OUTSIDE_FENCE");
  });

  test("denies an unapproved counterparty", () => {
    const { fence, action } = arrangeShoppingScenario();
    const wrongMerchantAction = {
      ...action,
      counterparty: "merchant:tempting-electronics-store",
    };

    expect(evaluateAction(fence, wrongMerchantAction, { now: deterministicNow }).reasonCode)
      .toBe("DENY_COUNTERPARTY");
  });

  test("denies an expired fence using the trusted evaluation clock", () => {
    const { fence, action } = arrangeShoppingScenario();
    const afterExpiry = new Date("2026-07-18T18:31:00.000Z");

    expect(evaluateAction(fence, action, { now: afterExpiry }).reasonCode)
      .toBe("DENY_FENCE_EXPIRED");
  });

  test("fails closed when the trusted evaluation clock is invalid", () => {
    const { fence, action } = arrangeShoppingScenario();
    const invalidClock = new Date("not-a-real-date");

    expect(evaluateAction(fence, action, { now: invalidClock }).reasonCode)
      .toBe("DENY_INVALID_INPUT");
  });

  test("denies every lifecycle status that grants no active authority", () => {
    const { fence, action } = arrangeShoppingScenario();
    const nonActiveFenceStatuses = [
      "draft",
      "suspended",
      "revoked",
      "expired",
      "exhausted",
    ] as const;

    for (const nonActiveFenceStatus of nonActiveFenceStatuses) {
      const nonActiveFence = { ...fence, status: nonActiveFenceStatus };

      expect(
        evaluateAction(nonActiveFence, action, { now: deterministicNow }).reasonCode,
      ).toBe("DENY_FENCE_NOT_ACTIVE");
    }
  });

  test("denies an exhausted action-count limit", () => {
    const { fence, action } = arrangeShoppingScenario();
    const exhaustedFence = { ...fence, actionCount: fence.maxActionCount ?? 0 };

    expect(evaluateAction(exhaustedFence, action, { now: deterministicNow }).reasonCode)
      .toBe("DENY_ACTION_COUNT_EXHAUSTED");
  });

  test("fails closed when a critical custom constraint has no evaluator", () => {
    const { fence, action } = arrangeShoppingScenario();
    const unsupportedFence = {
      ...fence,
      customConstraints: [
        {
          constraintId: "grocery-category-only",
          critical: true,
          parameters: { category: "grocery" },
        },
      ],
    };

    expect(evaluateAction(unsupportedFence, action, { now: deterministicNow }).reasonCode)
      .toBe("DENY_UNSUPPORTED_CRITICAL_CONSTRAINT");
  });

  test("asks the human when the active fence requires per-sensitive-action approval", () => {
    const { fence, action } = arrangeShoppingScenario();
    const approvalRequiredFence = {
      ...fence,
      approvalMode: "per-sensitive-action" as const,
    };

    expect(evaluateAction(approvalRequiredFence, action, { now: deterministicNow }).kind)
      .toBe("ask-human");
  });
});
