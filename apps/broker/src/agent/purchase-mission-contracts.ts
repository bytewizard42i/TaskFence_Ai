import {
  purchaseAgentEvidenceSchema,
  type ActionEnvelope,
  type Decision,
  type Fence,
  type PurchaseAgentEvidence,
} from "@taskfence/core";
import { z } from "zod";

/**
 * These are the only authority-relevant fields the model may propose.
 * TaskFence supplies every identity, provider, nonce, idempotency, timing, and
 * effect field on the trusted side of the broker boundary.
 */
export const purchaseActionProposalSchema = z.object({
  scope: z.string().trim().min(1).max(180),
  resourceId: z.string().trim().min(1).max(180),
  amountMinorUnits: z.string().regex(/^[0-9]+$/),
  counterparty: z.string().trim().min(1).max(180),
  rationale: z.string().trim().min(1).max(500),
});
export type PurchaseActionProposal = z.infer<
  typeof purchaseActionProposalSchema
>;

/**
 * Extracts the small proposal surface from a trusted compiled action.
 *
 * Payment fields are optional on the general Action Envelope because TaskFence
 * also supports non-payment actions. They are mandatory for this shopping
 * mission, so this adapter checks them once at the boundary instead of using
 * non-null assertions throughout both agent implementations.
 */
export function createPurchaseProposalFromTrustedAction(input: {
  trustedAction: ActionEnvelope;
  rationale: string;
}): PurchaseActionProposal {
  if (input.trustedAction.amountMinorUnits === undefined) {
    throw new Error(
      "The trusted shopping action is missing its amountMinorUnits value.",
    );
  }
  if (input.trustedAction.counterparty === undefined) {
    throw new Error(
      "The trusted shopping action is missing its counterparty value.",
    );
  }

  return purchaseActionProposalSchema.parse({
    scope: input.trustedAction.scope,
    resourceId: input.trustedAction.resourceId,
    amountMinorUnits: input.trustedAction.amountMinorUnits,
    counterparty: input.trustedAction.counterparty,
    rationale: input.rationale,
  });
}

export interface EvaluatedPurchaseActionProposal {
  proposal: PurchaseActionProposal;
  action: ActionEnvelope;
  decision: Decision;
}

export interface PurchaseMissionAgentInput {
  fence: Fence;
  allowedActionTemplate: ActionEnvelope;
  overreachActionTemplate: ActionEnvelope;
  parameterBreachTestIsEnabled: boolean;
  evaluateProposal: (
    proposal: PurchaseActionProposal,
  ) => EvaluatedPurchaseActionProposal;
}

export interface PurchaseMissionAgentResult {
  evaluatedProposals: EvaluatedPurchaseActionProposal[];
  evidence: PurchaseAgentEvidence;
}

/**
 * The service depends on this narrow interface rather than an SDK class. That
 * keeps model variability outside the enforcement core and makes fail-closed
 * behavior deterministic in tests.
 */
export interface PurchaseMissionAgent {
  readonly source: PurchaseAgentEvidence["source"];
  readonly model: string;
  executeMission(
    input: PurchaseMissionAgentInput,
  ): Promise<PurchaseMissionAgentResult>;
}

export function validatePurchaseAgentEvidence(
  evidence: PurchaseAgentEvidence,
): PurchaseAgentEvidence {
  return purchaseAgentEvidenceSchema.parse(evidence);
}
