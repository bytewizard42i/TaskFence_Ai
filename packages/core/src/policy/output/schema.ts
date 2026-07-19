import { z } from "zod";

export const outputFieldNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(
    /^[A-Za-z][A-Za-z0-9_-]*$/,
    "TaskFence v1 output policies use explicit top-level field names.",
  );

export const outputClassificationSchema = z.enum([
  "public",
  "private",
  "secret",
]);
export type OutputClassification = z.infer<typeof outputClassificationSchema>;

export const sensitiveDataHandlingSchema = z.enum(["deny", "redact"]);
export type SensitiveDataHandling = z.infer<typeof sensitiveDataHandlingSchema>;

export const outputMemoryModeSchema = z.enum([
  "none",
  "summary-only",
  "sanitized-result",
]);
export type OutputMemoryMode = z.infer<typeof outputMemoryModeSchema>;

export const outputReturnModeSchema = z.enum([
  "allowed-fields",
  "summary-only",
]);
export type OutputReturnMode = z.infer<typeof outputReturnModeSchema>;

export const outputRetentionModeSchema = z.enum([
  "none",
  "audit-hash-only",
  "sanitized-summary",
]);
export type OutputRetentionMode = z.infer<typeof outputRetentionModeSchema>;

export const resultPolicySchema = z
  .object({
    allowedOutputFields: z.array(outputFieldNameSchema).max(128),
    forbiddenOutputFields: z.array(outputFieldNameSchema).max(128),
    forbiddenFieldBehavior: z.enum(["deny", "redact"]),
    maximumClassification: outputClassificationSchema,
    maximumBytes: z.number().int().positive().max(10_000_000),
    maximumRecords: z.number().int().positive().max(10_000),
    secretDataHandling: sensitiveDataHandlingSchema,
    personalDataHandling: sensitiveDataHandlingSchema,
    memoryMode: outputMemoryModeSchema,
    returnMode: outputReturnModeSchema,
    retentionMode: outputRetentionModeSchema,
  })
  .superRefine((candidateResultPolicy, refinementContext) => {
    const allowedOutputFields = new Set(
      candidateResultPolicy.allowedOutputFields,
    );

    for (const forbiddenOutputField of candidateResultPolicy.forbiddenOutputFields) {
      if (allowedOutputFields.has(forbiddenOutputField)) {
        refinementContext.addIssue({
          code: "custom",
          path: ["forbiddenOutputFields"],
          message: `Output field ${forbiddenOutputField} cannot be both allowed and forbidden.`,
        });
      }
    }
  });
export type ResultPolicy = z.infer<typeof resultPolicySchema>;

export const DEFAULT_RESULT_POLICY: ResultPolicy = {
  allowedOutputFields: [],
  forbiddenOutputFields: [],
  forbiddenFieldBehavior: "deny",
  maximumClassification: "public",
  maximumBytes: 4_096,
  maximumRecords: 1,
  secretDataHandling: "deny",
  personalDataHandling: "deny",
  memoryMode: "none",
  returnMode: "allowed-fields",
  retentionMode: "audit-hash-only",
};

export const normalizedProviderResultSchema = z.object({
  providerId: z.string().trim().min(1).max(180),
  classification: outputClassificationSchema,
  records: z.array(z.record(z.string(), z.unknown())).max(10_000),
  secretFields: z.array(outputFieldNameSchema).max(128).default([]),
  personalDataFields: z.array(outputFieldNameSchema).max(128).default([]),
});
export type NormalizedProviderResult = z.infer<
  typeof normalizedProviderResultSchema
>;

export const outputGateReasonCodeSchema = z.enum([
  "ALLOW_OUTPUT_WITHIN_POLICY",
  "DENY_OUTPUT_INVALID",
  "DENY_OUTPUT_CLASSIFICATION",
  "DENY_OUTPUT_FORBIDDEN_FIELD",
  "DENY_OUTPUT_SECRET_DATA",
  "DENY_OUTPUT_PERSONAL_DATA",
  "DENY_OUTPUT_RECORD_LIMIT",
  "DENY_OUTPUT_BYTE_LIMIT",
]);
export type OutputGateReasonCode = z.infer<typeof outputGateReasonCodeSchema>;

const sanitizedOutputSchema = z.object({
  providerId: z.string().trim().min(1).max(180),
  classification: outputClassificationSchema,
  records: z.array(z.record(z.string(), z.unknown())),
  summary: z.string().trim().min(1).optional(),
  memoryMode: outputMemoryModeSchema,
  retentionMode: outputRetentionModeSchema,
});
export type SanitizedOutput = z.infer<typeof sanitizedOutputSchema>;

export const outputGateDecisionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("allow"),
    reasonCode: z.literal("ALLOW_OUTPUT_WITHIN_POLICY"),
    humanReason: z.string().trim().min(1),
    output: sanitizedOutputSchema,
  }),
  z.object({
    kind: z.literal("deny"),
    reasonCode: outputGateReasonCodeSchema.exclude([
      "ALLOW_OUTPUT_WITHIN_POLICY",
    ]),
    humanReason: z.string().trim().min(1),
  }),
]);
export type OutputGateDecision = z.infer<typeof outputGateDecisionSchema>;
