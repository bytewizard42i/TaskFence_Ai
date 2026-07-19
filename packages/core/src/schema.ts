import { z } from "zod";
import {
  DEFAULT_RESULT_POLICY,
  resultPolicySchema,
} from "./policy/output/schema";

export const TASKFENCE_SCHEMA_VERSION = "1.0" as const;

export const taskFenceModeSchema = z.enum(["demoLand", "realDeal"]);
export type TaskFenceMode = z.infer<typeof taskFenceModeSchema>;

/**
 * A Fence status is authority-bearing protocol state, not a display label.
 * Transition rules live in lifecycle.ts so every caller follows one state machine.
 */
export const fenceStatusSchema = z.enum([
  "draft",
  "active",
  "suspended",
  "revoked",
  "expired",
  "exhausted",
]);
export type FenceStatus = z.infer<typeof fenceStatusSchema>;

/**
 * TaskFence v1 intentionally uses a small exact-match scope vocabulary.
 * Wildcards and implicit scope hierarchies are rejected so attenuation stays explainable.
 */
export const scopeSchema = z
  .string()
  .trim()
  .min(3)
  .max(180)
  .regex(
    /^(repo:(read|write)|shell:run|net:call|pay):[A-Za-z0-9][A-Za-z0-9._:/-]*$/,
    "Scope must use an approved TaskFence v1 namespace and an explicit resource.",
  );
export type Scope = z.infer<typeof scopeSchema>;

export const stableAuthorityIdentifierSchema = z
  .string()
  .trim()
  .min(3)
  .max(180)
  .regex(
    /^[A-Za-z0-9][A-Za-z0-9._:/-]*$/,
    "Use a stable explicit authority identifier without whitespace or wildcards.",
  );

export const nonNegativeIntegerStringSchema = z
  .string()
  .regex(/^(0|[1-9][0-9]*)$/, "Use a non-negative base-10 integer string.");

export const isoTimestampSchema = z.string().refine(
  (candidateTimestamp) => Number.isFinite(Date.parse(candidateTimestamp)),
  "Use a valid ISO 8601 timestamp.",
);

const currencyCodeSchema = z
  .string()
  .regex(/^[A-Z]{3}$/, "Use a three-letter uppercase currency code.");

export const customConstraintSchema = z.object({
  constraintId: z.string().trim().min(1).max(100),
  critical: z.boolean(),
  parameters: z.record(z.string(), z.unknown()).default({}),
});
export type CustomConstraint = z.infer<typeof customConstraintSchema>;

export const fenceSchema = z
  .object({
    schemaVersion: z.literal(TASKFENCE_SCHEMA_VERSION),
    fenceId: z.string().trim().min(1).max(120),
    taskId: z.string().trim().min(1).max(120),
    grantId: z.string().trim().min(1).max(180).optional(),
    mode: taskFenceModeSchema,
    agentPublicKey: z.string().trim().min(1).max(512),
    purpose: stableAuthorityIdentifierSchema,
    allowedScopes: z.array(scopeSchema).min(1).max(64),
    allowedProviderIds: z.array(stableAuthorityIdentifierSchema).min(1).max(32),
    allowedResourceIds: z.array(stableAuthorityIdentifierSchema).min(1).max(128),
    plainLanguageSummary: z.string().trim().min(1).max(1_000),
    currency: currencyCodeSchema.optional(),
    perActionCapMinorUnits: nonNegativeIntegerStringSchema.optional(),
    cumulativeCapMinorUnits: nonNegativeIntegerStringSchema.optional(),
    cumulativeSpentMinorUnits: nonNegativeIntegerStringSchema.default("0"),
    expiresAt: isoTimestampSchema,
    allowedCounterparty: z.string().trim().min(1).max(240).optional(),
    parentFenceId: z.string().trim().min(1).max(120).optional(),
    delegationDepth: z.number().int().min(0).max(1).default(0),
    maximumChildDelegationDepth: z.number().int().min(0).max(1).default(0),
    resultPolicy: resultPolicySchema.default(DEFAULT_RESULT_POLICY),
    customConstraints: z.array(customConstraintSchema).max(32).default([]),
    maxActionCount: z.number().int().nonnegative().optional(),
    actionCount: z.number().int().nonnegative().default(0),
    approvalMode: z
      .enum(["fence-activation", "per-sensitive-action"])
      .default("per-sensitive-action"),
    status: fenceStatusSchema,
  })
  .superRefine((candidateFence, refinementContext) => {
    if (
      candidateFence.perActionCapMinorUnits !== undefined &&
      candidateFence.currency === undefined
    ) {
      refinementContext.addIssue({
        code: "custom",
        path: ["currency"],
        message: "Currency is required when a per-action cap is present.",
      });
    }

    if (
      candidateFence.cumulativeCapMinorUnits !== undefined &&
      candidateFence.currency === undefined
    ) {
      refinementContext.addIssue({
        code: "custom",
        path: ["currency"],
        message: "Currency is required when a cumulative cap is present.",
      });
    }

    if (
      candidateFence.cumulativeCapMinorUnits !== undefined &&
      BigInt(candidateFence.cumulativeSpentMinorUnits) >
        BigInt(candidateFence.cumulativeCapMinorUnits)
    ) {
      refinementContext.addIssue({
        code: "custom",
        path: ["cumulativeSpentMinorUnits"],
        message: "Recorded spend cannot exceed the cumulative cap.",
      });
    }

    if (
      candidateFence.maxActionCount !== undefined &&
      candidateFence.actionCount > candidateFence.maxActionCount
    ) {
      refinementContext.addIssue({
        code: "custom",
        path: ["actionCount"],
        message: "Recorded action count cannot exceed the configured maximum.",
      });
    }

    if (
      candidateFence.parentFenceId === undefined &&
      candidateFence.delegationDepth !== 0
    ) {
      refinementContext.addIssue({
        code: "custom",
        path: ["delegationDepth"],
        message: "A root Fence must use delegation depth zero.",
      });
    }

    if (
      candidateFence.parentFenceId !== undefined &&
      candidateFence.delegationDepth !== 1
    ) {
      refinementContext.addIssue({
        code: "custom",
        path: ["delegationDepth"],
        message: "TaskFence v1 supports direct child Fences at depth one only.",
      });
    }
  });
export type Fence = z.infer<typeof fenceSchema>;

export const actionEnvelopeSchema = z
  .object({
    schemaVersion: z.literal(TASKFENCE_SCHEMA_VERSION),
    actionId: z.string().trim().min(1).max(120),
    fenceId: z.string().trim().min(1).max(120),
    taskId: z.string().trim().min(1).max(120),
    agentPublicKey: z.string().trim().min(1).max(512),
    purpose: stableAuthorityIdentifierSchema,
    scope: scopeSchema,
    providerId: stableAuthorityIdentifierSchema,
    resourceId: stableAuthorityIdentifierSchema,
    requestedAt: isoTimestampSchema,
    amountMinorUnits: nonNegativeIntegerStringSchema.optional(),
    currency: currencyCodeSchema.optional(),
    counterparty: z.string().trim().min(1).max(240).optional(),
    createsExternalEffect: z.boolean().default(false),
    destructive: z.boolean().default(false),
    idempotencyKey: z.string().trim().min(12).max(240),
    contextNonce: z.string().trim().min(12).max(240),
  })
  .superRefine((candidateAction, refinementContext) => {
    const includesAmount = candidateAction.amountMinorUnits !== undefined;
    const includesCurrency = candidateAction.currency !== undefined;

    if (includesAmount !== includesCurrency) {
      refinementContext.addIssue({
        code: "custom",
        path: includesAmount ? ["currency"] : ["amountMinorUnits"],
        message: "Amount and currency must be supplied together.",
      });
    }

    if (candidateAction.scope.startsWith("pay:") && !includesAmount) {
      refinementContext.addIssue({
        code: "custom",
        path: ["amountMinorUnits"],
        message: "Payment scopes must include an explicit amount and currency.",
      });
    }
  });
export type ActionEnvelope = z.infer<typeof actionEnvelopeSchema>;

export const decisionReasonCodeSchema = z.enum([
  "ALLOW_WITHIN_FENCE",
  "DENY_INVALID_INPUT",
  "DENY_FENCE_ID_MISMATCH",
  "DENY_FENCE_NOT_ACTIVE",
  "DENY_FENCE_EXPIRED",
  "DENY_TASK_MISMATCH",
  "DENY_AGENT_MISMATCH",
  "DENY_PURPOSE_MISMATCH",
  "DENY_SCOPE_OUTSIDE_FENCE",
  "DENY_PROVIDER_OUTSIDE_FENCE",
  "DENY_RESOURCE_OUTSIDE_FENCE",
  "DENY_ACTION_COUNT_EXHAUSTED",
  "DENY_CURRENCY_MISMATCH",
  "DENY_PER_ACTION_CAP",
  "DENY_CUMULATIVE_CAP",
  "DENY_COUNTERPARTY",
  "DENY_UNSUPPORTED_CRITICAL_CONSTRAINT",
  "DENY_PROVIDER_UNAVAILABLE",
  "ASK_HUMAN_SENSITIVE_ACTION",
]);
export type DecisionReasonCode = z.infer<typeof decisionReasonCodeSchema>;

export const decisionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("allow"),
    reasonCode: decisionReasonCodeSchema,
    humanReason: z.string().min(1),
  }),
  z.object({
    kind: z.literal("deny"),
    reasonCode: decisionReasonCodeSchema,
    humanReason: z.string().min(1),
  }),
  z.object({
    kind: z.literal("ask-human"),
    reasonCode: decisionReasonCodeSchema,
    humanReason: z.string().min(1),
  }),
]);
export type Decision = z.infer<typeof decisionSchema>;

export const providerEvidenceKindSchema = z.enum([
  "simulated",
  "local",
  "sandbox",
  "testnet",
  "live",
]);
export type ProviderEvidenceKind = z.infer<typeof providerEvidenceKindSchema>;

export const receiptSchema = z.object({
  schemaVersion: z.literal(TASKFENCE_SCHEMA_VERSION),
  receiptId: z.string().trim().min(1).max(180),
  recordedAt: isoTimestampSchema,
  mode: taskFenceModeSchema,
  simulated: z.boolean(),
  providerEvidence: providerEvidenceKindSchema,
  fenceId: z.string().trim().min(1).max(120),
  actionId: z.string().trim().min(1).max(120),
  decision: decisionSchema,
  cumulativeSpentAfterMinorUnits: nonNegativeIntegerStringSchema,
  actionCountAfter: z.number().int().nonnegative(),
  previousReceiptHash: z.string().trim().min(1).optional(),
  receiptHash: z.string().trim().min(1),
});
export type Receipt = z.infer<typeof receiptSchema>;
