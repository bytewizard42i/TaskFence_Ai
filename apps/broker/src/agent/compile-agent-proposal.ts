import {
  actionEnvelopeSchema,
  type ActionEnvelope,
} from "@taskfence/core";
import type { PurchaseActionProposal } from "./purchase-mission-contracts";

/**
 * Converts untrusted model arguments into an Action Envelope without allowing
 * the model to choose its identity, provider, task, Fence, timestamps, or replay
 * protection. The returned envelope is still only a proposal. It cannot reach
 * a provider until the policy engine allows it and the ledger reserves it.
 */
export function compileAgentPurchaseProposal(input: {
  proposal: PurchaseActionProposal;
  trustedActionTemplate: ActionEnvelope;
  proposalSequence: number;
}): ActionEnvelope {
  return actionEnvelopeSchema.parse({
    ...input.trustedActionTemplate,
    actionId: `${input.trustedActionTemplate.actionId}-agent-${input.proposalSequence}`,
    scope: input.proposal.scope,
    resourceId: input.proposal.resourceId,
    amountMinorUnits: input.proposal.amountMinorUnits,
    counterparty: input.proposal.counterparty,
    idempotencyKey:
      `${input.trustedActionTemplate.idempotencyKey}-agent-${input.proposalSequence}`,
    contextNonce:
      `${input.trustedActionTemplate.contextNonce}-agent-${input.proposalSequence}`,
  });
}
