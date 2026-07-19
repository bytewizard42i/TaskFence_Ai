import Stripe from "stripe";
import {
  stripeSandboxPaymentIntentEvidenceSchema,
  stripeSandboxPaymentIntentRequestSchema,
  type StripeSandboxPaymentIntentEvidence,
  type StripeSandboxPaymentIntentGateway,
  type StripeSandboxPaymentIntentRequest,
} from "./stripe-sandbox-contracts";

const STRIPE_NETWORK_TIMEOUT_MILLISECONDS = 10_000;

/**
 * The only module that knows about Stripe's SDK. It returns a deliberately
 * reduced evidence object and never returns a PaymentIntent client secret.
 */
export class StripeSdkPaymentIntentGateway
  implements StripeSandboxPaymentIntentGateway
{
  private readonly stripeClient: Stripe;

  constructor(stripeSandboxSecretKey: string) {
    if (!stripeSandboxSecretKey.startsWith("sk_test_")) {
      throw new Error(
        "Stripe sandbox execution requires a server-side sk_test_ secret key.",
      );
    }

    this.stripeClient = new Stripe(stripeSandboxSecretKey, {
      maxNetworkRetries: 1,
      timeout: STRIPE_NETWORK_TIMEOUT_MILLISECONDS,
      telemetry: false,
    });
  }

  async createConfirmedPaymentIntent(
    candidateRequest: StripeSandboxPaymentIntentRequest,
  ): Promise<StripeSandboxPaymentIntentEvidence> {
    const request =
      stripeSandboxPaymentIntentRequestSchema.parse(candidateRequest);
    const paymentIntent = await this.stripeClient.paymentIntents.create(
      {
        amount: request.amountMinorUnits,
        currency: request.currency,
        confirm: true,
        payment_method: "pm_card_visa",
        payment_method_types: ["card"],
        description: request.itemDisplayName,
        metadata: {
          taskfence_action_id: request.taskFenceActionId,
          taskfence_fence_id: request.taskFenceFenceId,
          taskfence_resource_id: request.taskFenceResourceId,
        },
      },
      { idempotencyKey: request.idempotencyKey },
    );

    return stripeSandboxPaymentIntentEvidenceSchema.parse({
      paymentIntentId: paymentIntent.id,
      amountMinorUnits: paymentIntent.amount,
      currency: paymentIntent.currency,
      status: paymentIntent.status,
      livemode: paymentIntent.livemode,
    });
  }
}
