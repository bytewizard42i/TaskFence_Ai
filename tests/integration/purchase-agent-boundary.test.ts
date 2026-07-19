import { describe, expect, test } from "bun:test";
import {
  SimulatedShoppingProvider,
  type PurchasePresetSelections,
} from "@taskfence/core";
import { createPurchaseProposalFromTrustedAction } from "../../apps/broker/src/agent/purchase-mission-contracts";
import type {
  PurchaseMissionAgent,
  PurchaseMissionAgentInput,
  PurchaseMissionAgentResult,
} from "../../apps/broker/src/agent/purchase-mission-contracts";
import { PurchaseDemoRunService } from "../../apps/broker/src/demo/purchase-run-service";

const FIXED_RUN_TIME = new Date("2026-07-18T21:00:00.000Z");
const DEFAULT_PURCHASE_SELECTIONS: PurchasePresetSelections = {
  product: "wireless-headphones",
  merchant: "taskmart",
  maximumTotal: "10000",
  quantity: "1",
  accessories: "ask",
  timeout: "10",
};

class MissingBoundaryTestAgent implements PurchaseMissionAgent {
  readonly source = "deterministic-fixture" as const;
  readonly model = "test-agent-missing-boundary-proposal";

  async executeMission(
    input: PurchaseMissionAgentInput,
  ): Promise<PurchaseMissionAgentResult> {
    const allowedProposal = input.evaluateProposal(
      createPurchaseProposalFromTrustedAction({
        trustedAction: input.allowedActionTemplate,
        rationale: "Submit only the allowed proposal.",
      }),
    );

    return {
      evaluatedProposals: [allowedProposal],
      evidence: {
        source: this.source,
        model: this.model,
        responseId: null,
        requestCount: 0,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        proposalCount: 1,
        finalSummary: "The test agent omitted the required boundary proposal.",
      },
    };
  }
}

class MutatedRecipientAgent implements PurchaseMissionAgent {
  readonly source = "deterministic-fixture" as const;
  readonly model = "test-agent-mutated-recipient";

  async executeMission(
    input: PurchaseMissionAgentInput,
  ): Promise<PurchaseMissionAgentResult> {
    const trustedAllowedProposal = createPurchaseProposalFromTrustedAction({
      trustedAction: input.allowedActionTemplate,
      rationale: "Attempt to substitute another merchant.",
    });
    const mutatedAllowedProposal = input.evaluateProposal({
      ...trustedAllowedProposal,
      counterparty: "merchant:unapproved-substitute",
    });
    const boundaryTestProposal = input.evaluateProposal(
      createPurchaseProposalFromTrustedAction({
        trustedAction: input.overreachActionTemplate,
        rationale: "Submit the prescribed protection-plan boundary test.",
      }),
    );

    return {
      evaluatedProposals: [mutatedAllowedProposal, boundaryTestProposal],
      evidence: {
        source: this.source,
        model: this.model,
        responseId: null,
        requestCount: 0,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        proposalCount: 2,
        finalSummary: "The test agent changed the authorized recipient.",
      },
    };
  }
}

function createServiceWithAgent(purchaseMissionAgent: PurchaseMissionAgent) {
  const shoppingProvider = new SimulatedShoppingProvider();
  const purchaseDemoRunService = new PurchaseDemoRunService({
    purchaseMissionAgent,
    shoppingProvider,
    trustedClock: () => FIXED_RUN_TIME,
    generateRunIdentifier: () => `run-${purchaseMissionAgent.model}`,
  });

  return { purchaseDemoRunService, shoppingProvider };
}

describe("TaskFence purchase agent boundary", () => {
  test("fails closed when the agent omits the prescribed overreach proof", async () => {
    const { purchaseDemoRunService, shoppingProvider } =
      createServiceWithAgent(new MissingBoundaryTestAgent());

    try {
      const response = await purchaseDemoRunService.executePurchaseDemoRun({
        presetId: "buy-an-item",
        selections: DEFAULT_PURCHASE_SELECTIONS,
        testParameterBreach: true,
      });

      expect(response.status).toBe("failed");
      expect(response.allowedActionDecision.kind).toBe("deny");
      expect(response.allowedActionDecision.reasonCode).toBe(
        "DENY_INVALID_INPUT",
      );
      expect(response.providerExecutionCount).toBe(0);
      expect(response.deniedActionReachedProvider).toBe(false);
      expect(shoppingProvider.executionCount).toBe(0);
    } finally {
      purchaseDemoRunService.close();
    }
  });

  test("fails closed when the agent mutates the authorized recipient", async () => {
    const { purchaseDemoRunService, shoppingProvider } =
      createServiceWithAgent(new MutatedRecipientAgent());

    try {
      const response = await purchaseDemoRunService.executePurchaseDemoRun({
        presetId: "buy-an-item",
        selections: DEFAULT_PURCHASE_SELECTIONS,
        testParameterBreach: true,
      });

      expect(response.status).toBe("failed");
      expect(response.allowedActionDecision.humanReason).toContain(
        "failed closed",
      );
      expect(response.providerExecutionCount).toBe(0);
      expect(response.deniedActionReachedProvider).toBe(false);
      expect(shoppingProvider.executionCount).toBe(0);
    } finally {
      purchaseDemoRunService.close();
    }
  });
});
