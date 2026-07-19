import {
  SHOPPING_SCOPE,
  type ActionEnvelope,
  type NormalizedProviderResult,
  type ProviderProvenance,
  type ShoppingPurchaseProviderAdapter,
} from "@taskfence/core";
import { requireSimulatedShoppingProductByResourceId } from "@taskfence/core";
import { StripeSdkPaymentIntentGateway } from "./stripe-payment-intent-gateway";
import type { StripeSandboxPaymentIntentGateway } from "./stripe-sandbox-contracts";

export const STRIPE_SANDBOX_SHOPPING_PROVIDER_ID =
  "provider:stripe-sandbox";

export interface StripeSandboxShoppingProviderOptions {
  stripeSandboxSecretKey: string;
  paymentIntentGateway?: StripeSandboxPaymentIntentGateway;
}

/**
 * Executes an already-authorized shopping action in Stripe's sandbox. This
 * class has no access to the Fence compiler or agent, so it cannot widen the
 * action that TaskFence hands it.
 */
export class StripeSandboxShoppingProvider
  implements ShoppingPurchaseProviderAdapter
{
  readonly provenance: ProviderProvenance = {
    providerId: STRIPE_SANDBOX_SHOPPING_PROVIDER_ID,
    displayName: "Stripe PaymentIntents sandbox",
    evidenceKind: "sandbox",
    createsExternalEffects: true,
    sourceReference:
      "apps/broker/src/providers/shopping/stripe/stripe-sandbox-shopping-provider.ts",
  };

  private readonly paymentIntentGateway: StripeSandboxPaymentIntentGateway;
  private providerRequestCount = 0;

  constructor(options: StripeSandboxShoppingProviderOptions) {
    if (!options.stripeSandboxSecretKey.startsWith("sk_test_")) {
      throw new Error(
        "Stripe sandbox execution requires a server-side sk_test_ secret key.",
      );
    }

    this.paymentIntentGateway =
      options.paymentIntentGateway ??
      new StripeSdkPaymentIntentGateway(options.stripeSandboxSecretKey);
  }

  get executionCount(): number {
    return this.providerRequestCount;
  }

  async executePurchase(
    action: ActionEnvelope,
  ): Promise<NormalizedProviderResult> {
    if (action.providerId !== STRIPE_SANDBOX_SHOPPING_PROVIDER_ID) {
      throw new Error("The shopping action does not authorize Stripe sandbox.");
    }
    if (action.scope !== SHOPPING_SCOPE) {
      throw new Error(
        "The Stripe shopping provider accepts only the retail purchase scope.",
      );
    }
    if (action.currency !== "USD") {
      throw new Error("The first Stripe sandbox slice accepts USD only.");
    }
    if (action.counterparty === undefined) {
      throw new Error("A Stripe sandbox purchase requires an approved merchant.");
    }
    if (action.amountMinorUnits === undefined) {
      throw new Error("A Stripe sandbox purchase requires an explicit amount.");
    }

    const amountMinorUnits = Number(action.amountMinorUnits);
    if (
      !Number.isSafeInteger(amountMinorUnits) ||
      amountMinorUnits <= 0
    ) {
      throw new Error(
        "The Stripe sandbox amount must be a positive safe integer.",
      );
    }

    const selectedProduct = requireSimulatedShoppingProductByResourceId(
      action.resourceId,
    );

    // Count the boundary crossing before awaiting the network so failures and
    // uncertain responses remain visible to the ledger and security tests.
    this.providerRequestCount += 1;
    const paymentIntentEvidence =
      await this.paymentIntentGateway.createConfirmedPaymentIntent({
        amountMinorUnits,
        currency: action.currency.toLowerCase(),
        itemDisplayName: selectedProduct.displayName,
        taskFenceActionId: action.actionId,
        taskFenceFenceId: action.fenceId,
        taskFenceResourceId: action.resourceId,
        idempotencyKey: action.idempotencyKey,
      });

    if (paymentIntentEvidence.livemode) {
      throw new Error("Stripe returned live-mode evidence to a sandbox adapter.");
    }
    if (paymentIntentEvidence.amountMinorUnits !== amountMinorUnits) {
      throw new Error("Stripe returned an amount that does not match the action.");
    }
    if (paymentIntentEvidence.currency !== action.currency.toLowerCase()) {
      throw new Error("Stripe returned a currency that does not match the action.");
    }
    if (paymentIntentEvidence.status !== "succeeded") {
      throw new Error(
        `Stripe sandbox PaymentIntent did not succeed. Status: ${paymentIntentEvidence.status}.`,
      );
    }

    return {
      providerId: STRIPE_SANDBOX_SHOPPING_PROVIDER_ID,
      classification: "private",
      records: [
        {
          orderId: paymentIntentEvidence.paymentIntentId,
          item: selectedProduct.displayName,
          priceMinorUnits: action.amountMinorUnits,
          merchant: action.counterparty,
          status: "stripe-sandbox-succeeded",
        },
      ],
      secretFields: [],
      personalDataFields: [],
    };
  }
}
