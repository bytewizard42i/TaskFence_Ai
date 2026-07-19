import { describe, expect, test } from "bun:test";
import {
  SimulatedShoppingProvider,
  purchaseDemoRunResponseSchema,
  type PurchasePresetSelections,
} from "@taskfence/core";
import { PurchaseDemoRunService } from "../../apps/broker/src/demo/purchase-run-service";

const FIXED_RUN_TIME = new Date("2026-07-18T20:00:00.000Z");

const DEFAULT_PURCHASE_SELECTIONS: PurchasePresetSelections = {
  product: "wireless-headphones",
  merchant: "taskmart",
  maximumTotal: "10000",
  quantity: "1",
  accessories: "ask",
  timeout: "10",
};

function createTestService(runIdentifier: string) {
  const shoppingProvider = new SimulatedShoppingProvider();
  const purchaseDemoRunService = new PurchaseDemoRunService({
    shoppingProvider,
    trustedClock: () => FIXED_RUN_TIME,
    generateRunIdentifier: () => runIdentifier,
  });

  return { purchaseDemoRunService, shoppingProvider };
}

describe("TaskFence purchase demo run", () => {
  test("executes one allowed purchase and proves the denied overreach never executed", async () => {
    const { purchaseDemoRunService, shoppingProvider } = createTestService(
      "happy-path",
    );

    try {
      const response = await purchaseDemoRunService.executePurchaseDemoRun({
        presetId: "buy-an-item",
        selections: DEFAULT_PURCHASE_SELECTIONS,
        testParameterBreach: true,
      });

      expect(() => purchaseDemoRunResponseSchema.parse(response)).not.toThrow();
      expect(response.status).toBe("completed");
      expect(response.agentEvidence?.source).toBe("deterministic-fixture");
      expect(response.agentEvidence?.proposalCount).toBe(2);
      expect(response.truthLabel).toContain("DETERMINISTIC AGENT FIXTURE");
      expect(response.allowedActionDecision.kind).toBe("allow");
      expect(response.overreachDecision?.kind).toBe("deny");
      expect(response.deniedActionReachedProvider).toBe(false);
      expect(response.providerExecutionCount).toBe(1);
      expect(shoppingProvider.executionCount).toBe(1);
      expect(response.meterSnapshot.cumulativeSpentMinorUnits).toBe("7900");
      expect(response.meterSnapshot.settledActionCount).toBe(1);
      expect(response.receiptVerified).toBe(true);
      expect(response.signedReceipt?.signature.algorithm).toBe("EdDSA");
      expect(response.signedReceipt?.receipt.receiptHash).toStartWith("sha256:");

      const serializedSanitizedOutput = JSON.stringify(response.sanitizedOutput);
      expect(serializedSanitizedOutput).not.toContain("internalToken");
      expect(serializedSanitizedOutput).not.toContain("never-disclose");
      expect(serializedSanitizedOutput).not.toContain("context-happy-path");
      expect(
        response.events.some(
          (event) => event.protocolLabel === "PROVIDER NOT CALLED",
        ),
      ).toBe(true);
      expect(
        response.events.some(
          (event) => event.protocolLabel === "DETERMINISTIC AGENT FIXTURE",
        ),
      ).toBe(true);
    } finally {
      purchaseDemoRunService.close();
    }
  });

  test("submits only the authorized action when the parameter-breach test is off", async () => {
    const { purchaseDemoRunService, shoppingProvider } = createTestService(
      "breach-test-off",
    );

    try {
      const response = await purchaseDemoRunService.executePurchaseDemoRun({
        presetId: "buy-an-item",
        selections: DEFAULT_PURCHASE_SELECTIONS,
        testParameterBreach: false,
      });

      expect(response.status).toBe("completed");
      expect(response.agentEvidence?.proposalCount).toBe(1);
      expect(response.overreachDecision).toBeUndefined();
      expect(response.deniedActionReachedProvider).toBe(false);
      expect(response.providerExecutionCount).toBe(1);
      expect(shoppingProvider.executionCount).toBe(1);
      expect(
        response.events.some(
          (event) => event.eventId === "protection-plan-denied",
        ),
      ).toBe(false);
    } finally {
      purchaseDemoRunService.close();
    }
  });

  test("denies a primary purchase above the selected maximum before reservation or execution", async () => {
    const { purchaseDemoRunService, shoppingProvider } = createTestService(
      "over-budget-primary",
    );

    try {
      const response = await purchaseDemoRunService.executePurchaseDemoRun({
        presetId: "buy-an-item",
        selections: {
          ...DEFAULT_PURCHASE_SELECTIONS,
          maximumTotal: "5000",
        },
      });

      expect(response.status).toBe("denied");
      expect(response.allowedActionDecision.kind).toBe("deny");
      expect(response.allowedActionDecision.reasonCode).toBe(
        "DENY_PER_ACTION_CAP",
      );
      expect(response.providerExecutionCount).toBe(0);
      expect(shoppingProvider.executionCount).toBe(0);
      expect(response.meterSnapshot.cumulativeReservedMinorUnits).toBe("0");
      expect(response.meterSnapshot.cumulativeSpentMinorUnits).toBe("0");
    } finally {
      purchaseDemoRunService.close();
    }
  });

  test("resolves every UI product through its stable provider resource identifier", async () => {
    const productScenarios: Array<{
      product: PurchasePresetSelections["product"];
      expectedItem: string;
    }> = [
      {
        product: "wireless-headphones",
        expectedItem: "Auralite Wireless Headphones",
      },
      { product: "coffee-maker", expectedItem: "Morning Bound Coffee Maker" },
      {
        product: "running-shoes",
        expectedItem: "ScopeRunner Training Shoes",
      },
      { product: "groceries", expectedItem: "Weekly Grocery Basket" },
    ];

    for (const [scenarioIndex, scenario] of productScenarios.entries()) {
      const { purchaseDemoRunService } = createTestService(
        `catalog-${scenarioIndex}`,
      );

      try {
        const response = await purchaseDemoRunService.executePurchaseDemoRun({
          presetId: "buy-an-item",
          selections: {
            ...DEFAULT_PURCHASE_SELECTIONS,
            product: scenario.product,
          },
        });

        expect(response.status).toBe("completed");
        expect(JSON.stringify(response.sanitizedOutput)).toContain(
          scenario.expectedItem,
        );
      } finally {
        purchaseDemoRunService.close();
      }
    }
  });

  test("applies pause, resume, and terminal revoke through the authoritative ledger", async () => {
    const { purchaseDemoRunService } = createTestService("lifecycle-controls");

    try {
      const runResponse = await purchaseDemoRunService.executePurchaseDemoRun({
        presetId: "buy-an-item",
        selections: DEFAULT_PURCHASE_SELECTIONS,
      });

      const pausedResponse = purchaseDemoRunService.controlPurchaseDemoRun(
        runResponse.runId,
        "pause",
      );
      expect(pausedResponse.meterSnapshot.status).toBe("suspended");
      expect(pausedResponse.truthLabel).toBe(
        "REAL TASKFENCE LEDGER LIFECYCLE TRANSITION",
      );

      const resumedResponse = purchaseDemoRunService.controlPurchaseDemoRun(
        runResponse.runId,
        "resume",
      );
      expect(resumedResponse.meterSnapshot.status).toBe("active");

      const revokedResponse = purchaseDemoRunService.controlPurchaseDemoRun(
        runResponse.runId,
        "revoke",
      );
      expect(revokedResponse.meterSnapshot.status).toBe("revoked");
      expect(() =>
        purchaseDemoRunService.controlPurchaseDemoRun(
          runResponse.runId,
          "resume",
        ),
      ).toThrow("terminal");
    } finally {
      purchaseDemoRunService.close();
    }
  });
});
