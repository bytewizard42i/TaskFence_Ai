import {
  actionEnvelopeSchema,
  fenceSchema,
  type ActionEnvelope,
  type Decision,
  type DecisionReasonCode,
  type Fence,
} from "./schema";

export interface EvaluationContext {
  /**
   * Trusted broker time. Action payload timestamps are useful evidence, but they
   * must not decide expiry because an untrusted caller can forge them.
   */
  now: Date;
  supportedCriticalConstraintIds?: ReadonlySet<string>;
}

function allow(humanReason: string): Decision {
  return {
    kind: "allow",
    reasonCode: "ALLOW_WITHIN_FENCE",
    humanReason,
  };
}

function deny(reasonCode: DecisionReasonCode, humanReason: string): Decision {
  return { kind: "deny", reasonCode, humanReason };
}

function askHuman(humanReason: string): Decision {
  return {
    kind: "ask-human",
    reasonCode: "ASK_HUMAN_SENSITIVE_ACTION",
    humanReason,
  };
}

/**
 * Pure static policy evaluation. This function does not call providers, mutate counters,
 * reserve funds, or execute tools. Those effects belong to the broker transaction pipeline.
 */
export function evaluateAction(
  fence: Fence,
  action: ActionEnvelope,
  evaluationContext: EvaluationContext,
): Decision {
  /*
   * A broken or untrusted clock would make expiry checks meaningless. The safest
   * response is to deny before considering any other authority.
   */
  if (!Number.isFinite(evaluationContext.now.getTime())) {
    return deny(
      "DENY_INVALID_INPUT",
      "The trusted evaluation clock is invalid, so the action cannot be evaluated safely.",
    );
  }

  if (fence.fenceId !== action.fenceId) {
    return deny(
      "DENY_FENCE_ID_MISMATCH",
      "The action names a different fence and cannot borrow this authority.",
    );
  }

  if (fence.status !== "active") {
    return deny(
      "DENY_FENCE_NOT_ACTIVE",
      `Fence ${fence.fenceId} is ${fence.status}, so it grants no active authority.`,
    );
  }

  if (evaluationContext.now.getTime() >= Date.parse(fence.expiresAt)) {
    return deny("DENY_FENCE_EXPIRED", "The fence has reached its expiration time.");
  }

  if (action.taskId !== fence.taskId) {
    return deny(
      "DENY_TASK_MISMATCH",
      "The action belongs to a different task and cannot reuse this authority.",
    );
  }

  if (action.agentPublicKey !== fence.agentPublicKey) {
    return deny(
      "DENY_AGENT_MISMATCH",
      "The requesting agent does not match the agent bound to this Fence.",
    );
  }

  if (action.purpose !== fence.purpose) {
    return deny(
      "DENY_PURPOSE_MISMATCH",
      "The action purpose does not match the purpose bound to this Fence.",
    );
  }

  if (!fence.allowedScopes.includes(action.scope)) {
    return deny(
      "DENY_SCOPE_OUTSIDE_FENCE",
      `The exact scope ${action.scope} is outside this fence.`,
    );
  }

  if (!fence.allowedProviderIds.includes(action.providerId)) {
    return deny(
      "DENY_PROVIDER_OUTSIDE_FENCE",
      "The requested provider is outside this Fence.",
    );
  }

  if (!fence.allowedResourceIds.includes(action.resourceId)) {
    return deny(
      "DENY_RESOURCE_OUTSIDE_FENCE",
      "The requested resource is outside this Fence.",
    );
  }

  if (
    fence.maxActionCount !== undefined &&
    fence.actionCount >= fence.maxActionCount
  ) {
    return deny(
      "DENY_ACTION_COUNT_EXHAUSTED",
      "The fence has reached its maximum action count.",
    );
  }

  for (const customConstraint of fence.customConstraints) {
    const isSupported = evaluationContext.supportedCriticalConstraintIds?.has(
      customConstraint.constraintId,
    );

    if (customConstraint.critical && !isSupported) {
      return deny(
        "DENY_UNSUPPORTED_CRITICAL_CONSTRAINT",
        `Critical constraint ${customConstraint.constraintId} has no verified evaluator.`,
      );
    }
  }

  if (fence.currency !== undefined && action.currency !== undefined) {
    if (fence.currency !== action.currency) {
      return deny(
        "DENY_CURRENCY_MISMATCH",
        `The action currency ${action.currency} does not match ${fence.currency}.`,
      );
    }
  }

  if (action.amountMinorUnits !== undefined) {
    const requestedActionAmountMinorUnits = BigInt(action.amountMinorUnits);

    if (
      fence.perActionCapMinorUnits !== undefined &&
      requestedActionAmountMinorUnits > BigInt(fence.perActionCapMinorUnits)
    ) {
      return deny(
        "DENY_PER_ACTION_CAP",
        "The requested amount exceeds the per-action limit.",
      );
    }

    if (
      fence.cumulativeCapMinorUnits !== undefined &&
      BigInt(fence.cumulativeSpentMinorUnits) + requestedActionAmountMinorUnits >
        BigInt(fence.cumulativeCapMinorUnits)
    ) {
      return deny(
        "DENY_CUMULATIVE_CAP",
        "The requested amount exceeds the remaining cumulative budget.",
      );
    }
  }

  if (
    fence.allowedCounterparty !== undefined &&
    action.counterparty !== fence.allowedCounterparty
  ) {
    return deny(
      "DENY_COUNTERPARTY",
      "The requested counterparty is not permitted by this fence.",
    );
  }

  const isSensitiveAction =
    action.amountMinorUnits !== undefined ||
    action.createsExternalEffect ||
    action.destructive;

  if (isSensitiveAction && fence.approvalMode === "per-sensitive-action") {
    return askHuman("This sensitive action requires a fresh human approval.");
  }

  return allow("The action is inside the active fence and all configured limits.");
}

/**
 * Fail-closed entry point for untrusted JSON received by HTTP or MCP transports.
 */
export function evaluateUntrustedAction(
  candidateFence: unknown,
  candidateAction: unknown,
  evaluationContext: EvaluationContext,
): Decision {
  const parsedFence = fenceSchema.safeParse(candidateFence);
  const parsedAction = actionEnvelopeSchema.safeParse(candidateAction);

  if (!parsedFence.success || !parsedAction.success) {
    return deny(
      "DENY_INVALID_INPUT",
      "The fence or action envelope failed TaskFence schema validation.",
    );
  }

  return evaluateAction(parsedFence.data, parsedAction.data, evaluationContext);
}
