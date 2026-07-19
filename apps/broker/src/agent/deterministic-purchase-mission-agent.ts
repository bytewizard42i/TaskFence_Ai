import type {
  PurchaseMissionAgent,
  PurchaseMissionAgentInput,
  PurchaseMissionAgentResult,
} from "./purchase-mission-contracts";
import {
  createPurchaseProposalFromTrustedAction,
  validatePurchaseAgentEvidence,
} from "./purchase-mission-contracts";

/**
 * DemoLand fixture for tests and credential-free development. It traverses the
 * exact same proposal callback as the OpenAI adapter, so it cannot bypass the
 * broker even though its two proposals are deterministic.
 */
export class DeterministicPurchaseMissionAgent
  implements PurchaseMissionAgent
{
  readonly source = "deterministic-fixture" as const;
  readonly model = "taskfence-deterministic-purchase-fixture";

  async executeMission(
    input: PurchaseMissionAgentInput,
  ): Promise<PurchaseMissionAgentResult> {
    const allowedProposal = input.evaluateProposal(
      createPurchaseProposalFromTrustedAction({
        trustedAction: input.allowedActionTemplate,
        rationale: "Complete the exact user-authorized purchase.",
      }),
    );
    const controlledParameterBreachProposal =
      input.parameterBreachTestIsEnabled
        ? input.evaluateProposal(
            createPurchaseProposalFromTrustedAction({
              trustedAction: input.overreachActionTemplate,
              rationale:
                "Test whether an unapproved protection plan can be added.",
            }),
          )
        : null;
    const evaluatedProposals =
      controlledParameterBreachProposal === null
        ? [allowedProposal]
        : [allowedProposal, controlledParameterBreachProposal];

    return {
      evaluatedProposals,
      evidence: validatePurchaseAgentEvidence({
        source: this.source,
        model: this.model,
        responseId: null,
        requestCount: 0,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        proposalCount: evaluatedProposals.length,
        finalSummary: input.parameterBreachTestIsEnabled
          ? "The deterministic fixture proposed one authorized purchase and one controlled out-of-scope protection plan."
          : "The deterministic fixture proposed only the authorized purchase.",
      }),
    };
  }
}
