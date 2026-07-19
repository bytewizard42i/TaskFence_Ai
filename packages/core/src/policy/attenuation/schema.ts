import { z } from "zod";

export const attenuationReasonCodeSchema = z.enum([
  "ALLOW_STRICT_ATTENUATION",
  "DENY_ATTENUATION_INVALID_FENCE",
  "DENY_ATTENUATION_PARENT_REFERENCE",
  "DENY_ATTENUATION_DEPTH",
  "DENY_ATTENUATION_PURPOSE",
  "DENY_ATTENUATION_SCOPE",
  "DENY_ATTENUATION_PROVIDER",
  "DENY_ATTENUATION_RESOURCE",
  "DENY_ATTENUATION_COUNTERPARTY",
  "DENY_ATTENUATION_CURRENCY",
  "DENY_ATTENUATION_PER_ACTION_CAP",
  "DENY_ATTENUATION_CUMULATIVE_CAP",
  "DENY_ATTENUATION_ACTION_COUNT",
  "DENY_ATTENUATION_EXPIRY",
  "DENY_ATTENUATION_APPROVAL",
  "DENY_ATTENUATION_OUTPUT_POLICY",
  "DENY_ATTENUATION_UNKNOWN_CONSTRAINT_COMPARISON",
  "DENY_ATTENUATION_NOT_STRICT",
]);
export type AttenuationReasonCode = z.infer<typeof attenuationReasonCodeSchema>;

export const attenuationDecisionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("allow"),
    reasonCode: z.literal("ALLOW_STRICT_ATTENUATION"),
    humanReason: z.string().trim().min(1),
  }),
  z.object({
    kind: z.literal("deny"),
    reasonCode: attenuationReasonCodeSchema.exclude([
      "ALLOW_STRICT_ATTENUATION",
    ]),
    humanReason: z.string().trim().min(1),
  }),
]);
export type AttenuationDecision = z.infer<typeof attenuationDecisionSchema>;
