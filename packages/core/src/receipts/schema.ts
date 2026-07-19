import { z } from "zod";
import { receiptSchema } from "../schema";

export const receiptWithoutHashSchema = receiptSchema.omit({ receiptHash: true });
export type ReceiptWithoutHash = z.infer<typeof receiptWithoutHashSchema>;

export const signedTaskFenceReceiptSchema = z.object({
  receipt: receiptSchema,
  signature: z.object({
    algorithm: z.literal("EdDSA"),
    keyId: z.string().trim().min(1).max(180),
    compactJws: z.string().trim().min(20),
  }),
});
export type SignedTaskFenceReceipt = z.infer<
  typeof signedTaskFenceReceiptSchema
>;

export const receiptVerificationDecisionSchema = z.discriminatedUnion("valid", [
  z.object({
    valid: z.literal(true),
    receipt: receiptSchema,
  }),
  z.object({
    valid: z.literal(false),
    reason: z.string().trim().min(1).max(1_000),
  }),
]);
export type ReceiptVerificationDecision = z.infer<
  typeof receiptVerificationDecisionSchema
>;
