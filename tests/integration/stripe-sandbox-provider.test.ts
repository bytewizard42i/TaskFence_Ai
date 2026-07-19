import { describe, expect, test } from "bun:test";
import {
  compilePurchasePreset,
  type PurchasePresetSelections,
} from "@taskfence/core";
import { PurchaseDemoRunService } from "../../apps/broker/src/demo/purchase-run-service";
import { createConfiguredShoppingProvider } from "../../apps/broker/src/providers/shopping/create-configured-shopping-provider";
import {
  STRIPE_SANDBOX_SHOPPING_PROVIDER_ID,
  StripeSandboxShoppingProvider,
} from "../../apps/broker/src/providers/shopping/stripe/stripe-sandbox-shopping-provider";
import type {
  StripeSandboxPaymentIntentEvidence,
  StripeSandboxPaymentIntentGateway,
  StripeSandboxPaymentIntentRequest,
} from "../../apps/broker/src/providers/shopping/stripe/stripe-sandbox-contracts";

const FIXED_RUN_TIME = new Date("2026-07-18T20:00:00.000Z");
const TEST_ONLY_STRIPE_SECRET_KEY =
  "sk_test_taskfence_adapter_unit_test_not_a_real_secret";
const DEFAULT_PURCHASE_SELECTIONS: PurchasePresetSelections = {
  product: "wireless-headphones",
  merchant: "taskmart",
  maximumTotal: "10000",
  quantity: "1",
  accessories: "ask",
  timeout: "10",
};

class RecordingStripeSandboxGateway
  implements StripeSandboxPaymentIntentGateway
{
  readonly requests: StripeSandboxPaymentIntentRequest[] = [];

  constructor(
    private readonly overrideEvidence: Partial<StripeSandboxPaymentIntentEvidence> = {},
  ) {}

  async createConfirmedPaymentIntent(
    request: StripeSandboxPaymentIntentRequest,
  ): Promise<StripeSandboxPaymentIntentEvidence> {
    this.requests.push(request);

    return {
      paymentIntentId: "pi_taskfence_sandbox_test",
      amountMinorUnits: request.amountMinorUnits,
      currency: request.currency,
      status: "succeeded",
      livemode: false,
      ...this.overrideEvidence,
    };
  }
}

function createStripeSandboxAction(runId: string) {
  return compilePurchasePreset({
    runId,
    now: FIXED_RUN_TIME,
    agentPublicKey: "agent:test-stripe-sandbox",
    selections: DEFAULT_PURCHASE_SELECTIONS,
    mode: "realDeal",
    providerId: STRIPE_SANDBOX_SHOPPING_PROVIDER_ID,
  }).allowedPurchaseAction;
}

describe("Stripe sandbox shopping boundary", () => {
  test("sends one reduced, idempotent request and returns sanitized evidence", async () => {
    const recordingGateway = new RecordingStripeSandboxGateway();
    const provider = new StripeSandboxShoppingProvider({
      stripeSandboxSecretKey: TEST_ONLY_STRIPE_SECRET_KEY,
      paymentIntentGateway: recordingGateway,
    });
    const action = createStripeSandboxAction("stripe-happy-path");

    const result = await provider.executePurchase(action);

    expect(provider.executionCount).toBe(1);
    expect(recordingGateway.requests).toHaveLength(1);
    expect(recordingGateway.requests[0]?.idempotencyKey).toBe(
      action.idempotencyKey,
    );
    expect(recordingGateway.requests[0]?.amountMinorUnits).toBe(7900);
    expect(recordingGateway.requests[0]?.currency).toBe("usd");
    expect(result.providerId).toBe(STRIPE_SANDBOX_SHOPPING_PROVIDER_ID);
    expect(JSON.stringify(result)).not.toContain("client_secret");
    expect(JSON.stringify(result)).not.toContain(TEST_ONLY_STRIPE_SECRET_KEY);
  });

  test("rejects a non-Stripe action before crossing the provider boundary", async () => {
    const recordingGateway = new RecordingStripeSandboxGateway();
    const provider = new StripeSandboxShoppingProvider({
      stripeSandboxSecretKey: TEST_ONLY_STRIPE_SECRET_KEY,
      paymentIntentGateway: recordingGateway,
    });
    const action = {
      ...createStripeSandboxAction("wrong-provider"),
      providerId: "provider:unapproved",
    };

    await expect(provider.executePurchase(action)).rejects.toThrow(
      "does not authorize Stripe sandbox",
    );
    expect(provider.executionCount).toBe(0);
    expect(recordingGateway.requests).toHaveLength(0);
  });

  test("fails closed when Stripe evidence does not match the authorized amount", async () => {
    const recordingGateway = new RecordingStripeSandboxGateway({
      amountMinorUnits: 7_901,
    });
    const provider = new StripeSandboxShoppingProvider({
      stripeSandboxSecretKey: TEST_ONLY_STRIPE_SECRET_KEY,
      paymentIntentGateway: recordingGateway,
    });

    await expect(
      provider.executePurchase(createStripeSandboxAction("wrong-amount")),
    ).rejects.toThrow("amount that does not match");
    expect(provider.executionCount).toBe(1);
  });

  test("refuses live credentials even when a test gateway is injected", () => {
    expect(
      () =>
        new StripeSandboxShoppingProvider({
          stripeSandboxSecretKey: "sk_live_never_accept_this_key",
          paymentIntentGateway: new RecordingStripeSandboxGateway(),
        }),
    ).toThrow("sk_test_");
  });

  test("requires explicit provider selection and server-side credentials", () => {
    expect(
      createConfiguredShoppingProvider({}).provenance.evidenceKind,
    ).toBe("simulated");
    expect(() =>
      createConfiguredShoppingProvider({
        TASKFENCE_SHOPPING_PROVIDER: "stripe-sandbox",
      }),
    ).toThrow("STRIPE_SECRET_KEY");
    expect(() =>
      createConfiguredShoppingProvider({
        TASKFENCE_SHOPPING_PROVIDER: "unexpected-provider",
      }),
    ).toThrow("simulated or stripe-sandbox");
  });

  test("runs the complete TaskFence gateway with Stripe sandbox provenance", async () => {
    const recordingGateway = new RecordingStripeSandboxGateway();
    const provider = new StripeSandboxShoppingProvider({
      stripeSandboxSecretKey: TEST_ONLY_STRIPE_SECRET_KEY,
      paymentIntentGateway: recordingGateway,
    });
    const service = new PurchaseDemoRunService({
      shoppingProvider: provider,
      trustedClock: () => FIXED_RUN_TIME,
      generateRunIdentifier: () => "stripe-complete-gateway",
    });

    try {
      const response = await service.executePurchaseDemoRun({
        presetId: "buy-an-item",
        selections: DEFAULT_PURCHASE_SELECTIONS,
        testParameterBreach: true,
      });

      expect(response.status).toBe("completed");
      expect(response.truthLabel).toContain("STRIPE SANDBOX");
      expect(response.truthLabel).toContain("NO REAL MONEY MOVES");
      expect(response.deniedActionReachedProvider).toBe(false);
      expect(response.providerExecutionCount).toBe(1);
      expect(response.signedReceipt?.receipt.mode).toBe("realDeal");
      expect(response.signedReceipt?.receipt.simulated).toBe(false);
      expect(response.signedReceipt?.receipt.providerEvidence).toBe("sandbox");
      expect(
        response.events.some(
          (event) => event.protocolLabel === "STRIPE SANDBOX",
        ),
      ).toBe(true);
    } finally {
      service.close();
    }
  });
});
