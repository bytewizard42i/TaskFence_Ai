import { describe, expect, test } from "bun:test";
import {
  compareDirectChildFenceAttenuation,
  createShoppingFence,
  type Fence,
  type ResultPolicy,
} from "@taskfence/core";

const deterministicNow = new Date("2026-07-18T18:00:00.000Z");

const parentResultPolicy: ResultPolicy = {
  allowedOutputFields: ["item", "price", "orderId"],
  forbiddenOutputFields: ["internalToken"],
  forbiddenFieldBehavior: "redact",
  maximumClassification: "private",
  maximumBytes: 4_096,
  maximumRecords: 3,
  secretDataHandling: "redact",
  personalDataHandling: "redact",
  memoryMode: "sanitized-result",
  returnMode: "allowed-fields",
  retentionMode: "sanitized-summary",
};

function createDelegatingParentFence(): Fence {
  return {
    ...createShoppingFence(deterministicNow),
    allowedScopes: ["pay:grocery:purchase", "net:call:grocery.example"],
    maximumChildDelegationDepth: 1,
    resultPolicy: parentResultPolicy,
  };
}

function createStrictChildFence(parentFence: Fence): Fence {
  return {
    ...parentFence,
    fenceId: "fence-shopping-child-001",
    parentFenceId: parentFence.fenceId,
    delegationDepth: 1,
    maximumChildDelegationDepth: 0,
    allowedScopes: ["pay:grocery:purchase"],
    perActionCapMinorUnits: "1500",
    cumulativeCapMinorUnits: "3000",
    maxActionCount: 2,
    expiresAt: new Date(
      Date.parse(parentFence.expiresAt) - 5 * 60 * 1_000,
    ).toISOString(),
    resultPolicy: {
      ...parentResultPolicy,
      allowedOutputFields: ["item", "price"],
      forbiddenOutputFields: ["internalToken", "orderId"],
      forbiddenFieldBehavior: "deny",
      maximumClassification: "public",
      maximumBytes: 2_048,
      maximumRecords: 1,
      secretDataHandling: "deny",
      personalDataHandling: "deny",
      memoryMode: "summary-only",
      returnMode: "summary-only",
      retentionMode: "audit-hash-only",
    },
  };
}

describe("TaskFence direct-child attenuation", () => {
  test("allows a child that strictly narrows every changed dimension", () => {
    const parentFence = createDelegatingParentFence();
    const childFence = createStrictChildFence(parentFence);

    expect(compareDirectChildFenceAttenuation(parentFence, childFence)).toEqual({
      kind: "allow",
      reasonCode: "ALLOW_STRICT_ATTENUATION",
      humanReason: "The direct child Fence is a strict subset of the parent authority.",
    });
  });

  test("denies scope, money, action, expiry, approval, and disclosure broadening", () => {
    const parentFence = createDelegatingParentFence();
    const strictChildFence = createStrictChildFence(parentFence);
    const broadeningCases: Array<{
      childFence: Fence;
      expectedReasonCode: string;
    }> = [
      {
        childFence: {
          ...strictChildFence,
          allowedScopes: ["pay:grocery:purchase", "shell:run:unapproved"],
        },
        expectedReasonCode: "DENY_ATTENUATION_SCOPE",
      },
      {
        childFence: { ...strictChildFence, perActionCapMinorUnits: "3000" },
        expectedReasonCode: "DENY_ATTENUATION_PER_ACTION_CAP",
      },
      {
        childFence: { ...strictChildFence, cumulativeCapMinorUnits: "8000" },
        expectedReasonCode: "DENY_ATTENUATION_CUMULATIVE_CAP",
      },
      {
        childFence: { ...strictChildFence, maxActionCount: 6 },
        expectedReasonCode: "DENY_ATTENUATION_ACTION_COUNT",
      },
      {
        childFence: {
          ...strictChildFence,
          expiresAt: new Date(
            Date.parse(parentFence.expiresAt) + 1_000,
          ).toISOString(),
        },
        expectedReasonCode: "DENY_ATTENUATION_EXPIRY",
      },
      {
        childFence: {
          ...strictChildFence,
          resultPolicy: {
            ...strictChildFence.resultPolicy,
            allowedOutputFields: ["item", "notGrantedByParent"],
          },
        },
        expectedReasonCode: "DENY_ATTENUATION_OUTPUT_POLICY",
      },
      {
        childFence: {
          ...strictChildFence,
          approvalMode: "fence-activation",
        },
        expectedReasonCode: "DENY_ATTENUATION_APPROVAL",
      },
    ];

    const approvalRequiringParentFence = {
      ...parentFence,
      approvalMode: "per-sensitive-action" as const,
    };

    for (const broadeningCase of broadeningCases) {
      const parentForComparison =
        broadeningCase.expectedReasonCode === "DENY_ATTENUATION_APPROVAL"
          ? approvalRequiringParentFence
          : parentFence;
      const decision = compareDirectChildFenceAttenuation(
        parentForComparison,
        broadeningCase.childFence,
      );

      expect(decision.kind).toBe("deny");
      expect(decision.reasonCode).toBe(broadeningCase.expectedReasonCode);
    }
  });

  test("fails closed when opaque custom constraints change", () => {
    const parentFence = createDelegatingParentFence();
    const childFence = {
      ...createStrictChildFence(parentFence),
      customConstraints: [
        {
          constraintId: "untyped-category-rule",
          critical: true,
          parameters: { category: "grocery" },
        },
      ],
    };

    expect(
      compareDirectChildFenceAttenuation(parentFence, childFence).reasonCode,
    ).toBe("DENY_ATTENUATION_UNKNOWN_CONSTRAINT_COMPARISON");
  });

  test("denies a child that copies authority without narrowing it", () => {
    const parentFence = createDelegatingParentFence();
    const copiedChildFence: Fence = {
      ...parentFence,
      fenceId: "fence-shopping-child-copy",
      parentFenceId: parentFence.fenceId,
      delegationDepth: 1,
    };

    expect(
      compareDirectChildFenceAttenuation(parentFence, copiedChildFence).reasonCode,
    ).toBe("DENY_ATTENUATION_NOT_STRICT");
  });

  test("denies incorrect parent identity and unsupported delegation depth", () => {
    const parentFence = createDelegatingParentFence();
    const childFence = createStrictChildFence(parentFence);

    expect(
      compareDirectChildFenceAttenuation(parentFence, {
        ...childFence,
        parentFenceId: "fence-someone-else",
      }).reasonCode,
    ).toBe("DENY_ATTENUATION_PARENT_REFERENCE");

    expect(
      compareDirectChildFenceAttenuation(
        { ...parentFence, maximumChildDelegationDepth: 0 },
        childFence,
      ).reasonCode,
    ).toBe("DENY_ATTENUATION_DEPTH");
  });
});
