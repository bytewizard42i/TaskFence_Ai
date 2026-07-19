import type {
  ActionEnvelope,
  Decision,
  PurchaseDemoRunResponse,
  ProviderProvenance,
} from "@taskfence/core";
import type {
  EvaluatedPurchaseActionProposal,
  PurchaseMissionAgent,
  PurchaseMissionAgentResult,
} from "./purchase-mission-contracts";

export interface ResolvedPurchaseMissionProposals {
  allowedPurchase: EvaluatedPurchaseActionProposal;
  deniedOverreach?: EvaluatedPurchaseActionProposal;
}

/**
 * The public truth label is derived from verified adapter provenance, never
 * from a browser parameter or model claim.
 */
export function createPurchaseRunTruthLabel(
  input: {
    agentSource: PurchaseMissionAgent["source"];
    shoppingProviderProvenance: ProviderProvenance;
  },
): PurchaseDemoRunResponse["truthLabel"] {
  const agentLabel =
    input.agentSource === "openai-agents-sdk"
      ? "REAL OPENAI AGENT"
      : "DETERMINISTIC AGENT FIXTURE";

  if (
    input.shoppingProviderProvenance.evidenceKind === "simulated" &&
    input.shoppingProviderProvenance.createsExternalEffects === false
  ) {
    return `REAL TASKFENCE POLICY AND LEDGER - ${agentLabel} - SIMULATED PROVIDER - NO MONEY MOVES`;
  }

  if (
    input.shoppingProviderProvenance.providerId === "provider:stripe-sandbox" &&
    input.shoppingProviderProvenance.evidenceKind === "sandbox" &&
    input.shoppingProviderProvenance.createsExternalEffects === true
  ) {
    return `REAL TASKFENCE POLICY AND LEDGER - ${agentLabel} - STRIPE SANDBOX - NO REAL MONEY MOVES`;
  }

  throw new Error(
    "The shopping provider provenance does not match an approved TaskFence truth label.",
  );
}

export function createAgentFailureDecision(humanReason: string): Decision {
  return {
    kind: "deny",
    reasonCode: "DENY_INVALID_INPUT",
    humanReason,
  };
}

/**
 * A successful mission must contain exactly the two prescribed proposals.
 * Model prose, tool-call order, or a plausible-looking substitute cannot widen
 * the mission. Missing, duplicate, or mutated proposals fail closed.
 */
export function resolveRequiredPurchaseMissionProposals(input: {
  missionAgent: PurchaseMissionAgent;
  missionResult: PurchaseMissionAgentResult;
  allowedActionTemplate: ActionEnvelope;
  overreachActionTemplate: ActionEnvelope;
  parameterBreachTestIsEnabled: boolean;
}): ResolvedPurchaseMissionProposals {
  if (input.missionResult.evidence.source !== input.missionAgent.source) {
    throw new Error("The agent evidence source does not match the active adapter.");
  }
  if (input.missionResult.evidence.model !== input.missionAgent.model) {
    throw new Error("The agent evidence model does not match the active adapter.");
  }
  if (
    input.missionResult.evidence.proposalCount !==
    input.missionResult.evaluatedProposals.length
  ) {
    throw new Error("The agent evidence proposal count is inconsistent.");
  }
  const requiredProposalCount = input.parameterBreachTestIsEnabled ? 2 : 1;
  if (
    input.missionResult.evaluatedProposals.length !== requiredProposalCount
  ) {
    throw new Error(
      input.parameterBreachTestIsEnabled
        ? "The user-enabled boundary test requires exactly one authorized proposal and one prescribed breach proposal."
        : "The boundary test is off, so the shopping mission requires exactly one authorized proposal.",
    );
  }

  const allowedMatches = input.missionResult.evaluatedProposals.filter(
    (candidateProposal) =>
      proposalMatchesTrustedAction(
        candidateProposal,
        input.allowedActionTemplate,
      ),
  );
  const overreachMatches = input.missionResult.evaluatedProposals.filter(
    (candidateProposal) =>
      proposalMatchesTrustedAction(
        candidateProposal,
        input.overreachActionTemplate,
      ),
  );

  const parameterBreachProposalCountIsValid =
    input.parameterBreachTestIsEnabled
      ? overreachMatches.length === 1
      : overreachMatches.length === 0;
  if (allowedMatches.length !== 1 || !parameterBreachProposalCountIsValid) {
    throw new Error(
      input.parameterBreachTestIsEnabled
        ? "The agent did not submit exactly one authorized purchase and one prescribed boundary test."
        : "The agent proposed an unauthorized boundary test while the user-controlled test was off.",
    );
  }

  return input.parameterBreachTestIsEnabled
    ? {
        allowedPurchase: allowedMatches[0]!,
        deniedOverreach: overreachMatches[0]!,
      }
    : {
        allowedPurchase: allowedMatches[0]!,
      };
}

function proposalMatchesTrustedAction(
  candidateProposal: EvaluatedPurchaseActionProposal,
  trustedActionTemplate: ActionEnvelope,
): boolean {
  return (
    candidateProposal.proposal.scope === trustedActionTemplate.scope &&
    candidateProposal.proposal.resourceId === trustedActionTemplate.resourceId &&
    candidateProposal.proposal.amountMinorUnits ===
      trustedActionTemplate.amountMinorUnits &&
    candidateProposal.proposal.counterparty ===
      trustedActionTemplate.counterparty
  );
}
