import { fenceSchema, type Fence } from "../../schema";
import { compareResultPolicyAttenuation } from "../output/attenuation";
import type {
  AttenuationDecision,
  AttenuationReasonCode,
} from "./schema";

function denyAttenuation(
  reasonCode: Exclude<AttenuationReasonCode, "ALLOW_STRICT_ATTENUATION">,
  humanReason: string,
): AttenuationDecision {
  return { kind: "deny", reasonCode, humanReason };
}

function compareOptionalBigIntLimit(
  parentLimit: string | undefined,
  childLimit: string | undefined,
): "equal" | "narrower" | "broader" {
  if (parentLimit === undefined) {
    return childLimit === undefined ? "equal" : "narrower";
  }
  if (childLimit === undefined) {
    return "broader";
  }

  const parentLimitValue = BigInt(parentLimit);
  const childLimitValue = BigInt(childLimit);
  if (childLimitValue > parentLimitValue) {
    return "broader";
  }
  return childLimitValue < parentLimitValue ? "narrower" : "equal";
}

function remainingMoneyCapacity(fence: Fence): string | undefined {
  if (fence.cumulativeCapMinorUnits === undefined) {
    return undefined;
  }
  return (
    BigInt(fence.cumulativeCapMinorUnits) -
    BigInt(fence.cumulativeSpentMinorUnits)
  ).toString();
}

function remainingActionCapacity(fence: Fence): number | undefined {
  if (fence.maxActionCount === undefined) {
    return undefined;
  }
  return fence.maxActionCount - fence.actionCount;
}

/**
 * Compares a direct child Fence against its parent without interpreting model
 * prose. Unknown custom-constraint semantics fail closed instead of pretending
 * that two opaque parameter objects have a safe ordering.
 */
export function compareDirectChildFenceAttenuation(
  candidateParentFence: unknown,
  candidateChildFence: unknown,
): AttenuationDecision {
  const parsedParentFence = fenceSchema.safeParse(candidateParentFence);
  const parsedChildFence = fenceSchema.safeParse(candidateChildFence);
  if (!parsedParentFence.success || !parsedChildFence.success) {
    return denyAttenuation(
      "DENY_ATTENUATION_INVALID_FENCE",
      "The parent or child Fence failed protocol validation.",
    );
  }

  const parentFence = parsedParentFence.data;
  const childFence = parsedChildFence.data;
  let containsStrictNarrowing = false;

  if (childFence.parentFenceId !== parentFence.fenceId) {
    return denyAttenuation(
      "DENY_ATTENUATION_PARENT_REFERENCE",
      "The child Fence does not reference the supplied parent Fence.",
    );
  }

  if (
    childFence.delegationDepth !== parentFence.delegationDepth + 1 ||
    childFence.delegationDepth > parentFence.maximumChildDelegationDepth
  ) {
    return denyAttenuation(
      "DENY_ATTENUATION_DEPTH",
      "The requested child depth is outside the parent delegation limit.",
    );
  }

  if (childFence.purpose !== parentFence.purpose) {
    return denyAttenuation(
      "DENY_ATTENUATION_PURPOSE",
      "TaskFence cannot prove that a changed purpose is narrower than the parent purpose.",
    );
  }

  const parentScopes = new Set(parentFence.allowedScopes);
  if (!childFence.allowedScopes.every((scope) => parentScopes.has(scope))) {
    return denyAttenuation(
      "DENY_ATTENUATION_SCOPE",
      "The child Fence introduces a scope that the parent never granted.",
    );
  }
  containsStrictNarrowing ||=
    childFence.allowedScopes.length < parentFence.allowedScopes.length;

  const parentProviderIds = new Set(parentFence.allowedProviderIds);
  if (
    !childFence.allowedProviderIds.every((providerId) =>
      parentProviderIds.has(providerId),
    )
  ) {
    return denyAttenuation(
      "DENY_ATTENUATION_PROVIDER",
      "The child Fence introduces a provider that the parent never granted.",
    );
  }
  containsStrictNarrowing ||=
    childFence.allowedProviderIds.length < parentFence.allowedProviderIds.length;

  const parentResourceIds = new Set(parentFence.allowedResourceIds);
  if (
    !childFence.allowedResourceIds.every((resourceId) =>
      parentResourceIds.has(resourceId),
    )
  ) {
    return denyAttenuation(
      "DENY_ATTENUATION_RESOURCE",
      "The child Fence introduces a resource that the parent never granted.",
    );
  }
  containsStrictNarrowing ||=
    childFence.allowedResourceIds.length < parentFence.allowedResourceIds.length;

  if (
    parentFence.allowedCounterparty !== undefined &&
    childFence.allowedCounterparty !== parentFence.allowedCounterparty
  ) {
    return denyAttenuation(
      "DENY_ATTENUATION_COUNTERPARTY",
      "The child Fence removes or changes the parent counterparty restriction.",
    );
  }
  containsStrictNarrowing ||=
    parentFence.allowedCounterparty === undefined &&
    childFence.allowedCounterparty !== undefined;

  if (
    parentFence.currency !== undefined &&
    childFence.currency !== parentFence.currency
  ) {
    return denyAttenuation(
      "DENY_ATTENUATION_CURRENCY",
      "The child Fence removes or changes the parent currency binding.",
    );
  }
  containsStrictNarrowing ||=
    parentFence.currency === undefined && childFence.currency !== undefined;

  const perActionCapComparison = compareOptionalBigIntLimit(
    parentFence.perActionCapMinorUnits,
    childFence.perActionCapMinorUnits,
  );
  if (perActionCapComparison === "broader") {
    return denyAttenuation(
      "DENY_ATTENUATION_PER_ACTION_CAP",
      "The child per-action cap is broader than the parent cap.",
    );
  }
  containsStrictNarrowing ||= perActionCapComparison === "narrower";

  const cumulativeCapComparison = compareOptionalBigIntLimit(
    remainingMoneyCapacity(parentFence),
    remainingMoneyCapacity(childFence),
  );
  if (cumulativeCapComparison === "broader") {
    return denyAttenuation(
      "DENY_ATTENUATION_CUMULATIVE_CAP",
      "The child remaining money capacity exceeds the parent remaining capacity.",
    );
  }
  containsStrictNarrowing ||= cumulativeCapComparison === "narrower";

  const parentRemainingActionCapacity = remainingActionCapacity(parentFence);
  const childRemainingActionCapacity = remainingActionCapacity(childFence);
  if (
    parentRemainingActionCapacity !== undefined &&
    (childRemainingActionCapacity === undefined ||
      childRemainingActionCapacity > parentRemainingActionCapacity)
  ) {
    return denyAttenuation(
      "DENY_ATTENUATION_ACTION_COUNT",
      "The child remaining action capacity exceeds the parent.",
    );
  }
  containsStrictNarrowing ||=
    parentRemainingActionCapacity === undefined
      ? childRemainingActionCapacity !== undefined
      : childRemainingActionCapacity !== undefined &&
        childRemainingActionCapacity < parentRemainingActionCapacity;

  const parentExpiryTime = Date.parse(parentFence.expiresAt);
  const childExpiryTime = Date.parse(childFence.expiresAt);
  if (childExpiryTime > parentExpiryTime) {
    return denyAttenuation(
      "DENY_ATTENUATION_EXPIRY",
      "The child Fence expires later than its parent.",
    );
  }
  containsStrictNarrowing ||= childExpiryTime < parentExpiryTime;

  if (
    parentFence.approvalMode === "per-sensitive-action" &&
    childFence.approvalMode !== "per-sensitive-action"
  ) {
    return denyAttenuation(
      "DENY_ATTENUATION_APPROVAL",
      "The child Fence removes the parent's sensitive-action approval requirement.",
    );
  }
  containsStrictNarrowing ||=
    parentFence.approvalMode === "fence-activation" &&
    childFence.approvalMode === "per-sensitive-action";

  const resultPolicyComparison = compareResultPolicyAttenuation(
    parentFence.resultPolicy,
    childFence.resultPolicy,
  );
  if (!resultPolicyComparison.isSubset) {
    return denyAttenuation(
      "DENY_ATTENUATION_OUTPUT_POLICY",
      resultPolicyComparison.violations[0] ??
        "The child Result Policy is broader than the parent.",
    );
  }
  containsStrictNarrowing ||= resultPolicyComparison.isStrictlyNarrower;

  if (
    JSON.stringify(childFence.customConstraints) !==
    JSON.stringify(parentFence.customConstraints)
  ) {
    return denyAttenuation(
      "DENY_ATTENUATION_UNKNOWN_CONSTRAINT_COMPARISON",
      "TaskFence cannot prove attenuation for changed custom constraints without a typed comparator.",
    );
  }

  if (!containsStrictNarrowing) {
    return denyAttenuation(
      "DENY_ATTENUATION_NOT_STRICT",
      "A child Fence must narrow at least one governed authority dimension.",
    );
  }

  return {
    kind: "allow",
    reasonCode: "ALLOW_STRICT_ATTENUATION",
    humanReason: "The direct child Fence is a strict subset of the parent authority.",
  };
}
