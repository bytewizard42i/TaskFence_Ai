import { z } from "zod";

export const stripeSandboxPaymentIntentRequestSchema = z.object({
  amountMinorUnits: z.number().int().positive().safe(),
  currency: z.string().regex(/^[a-z]{3}$/),
  itemDisplayName: z.string().trim().min(1).max(240),
  taskFenceActionId: z.string().trim().min(1).max(120),
  taskFenceFenceId: z.string().trim().min(1).max(120),
  taskFenceResourceId: z.string().trim().min(1).max(180),
  idempotencyKey: z.string().trim().min(12).max(240),
});
export type StripeSandboxPaymentIntentRequest = z.infer<
  typeof stripeSandboxPaymentIntentRequestSchema
>;

export const stripeSandboxPaymentIntentEvidenceSchema = z.object({
  paymentIntentId: z.string().trim().startsWith("pi_").max(180),
  amountMinorUnits: z.number().int().positive().safe(),
  currency: z.string().regex(/^[a-z]{3}$/),
  status: z.string().trim().min(1).max(80),
  livemode: z.literal(false),
});
export type StripeSandboxPaymentIntentEvidence = z.infer<
  typeof stripeSandboxPaymentIntentEvidenceSchema
>;

/**
 * This narrow gateway prevents Stripe SDK objects, including client secrets,
 * from crossing into the TaskFence provider adapter or its output gate.
 */
export interface StripeSandboxPaymentIntentGateway {
  createConfirmedPaymentIntent(
    request: StripeSandboxPaymentIntentRequest,
  ): Promise<StripeSandboxPaymentIntentEvidence>;
}
