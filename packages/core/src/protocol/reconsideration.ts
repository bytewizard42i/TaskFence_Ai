import { z } from "zod";
import {
  TASKFENCE_SCHEMA_VERSION,
  isoTimestampSchema,
  stableAuthorityIdentifierSchema,
} from "../schema";

/**
 * A reconsideration request is advice, not authority. It lets an Ai explain a
 * potentially useful exception without retrying a denied action or quietly
 * expanding the active Fence.
 */
export const reconsiderationEvidenceSchema = z.object({
  source: z.enum([
    "current-task-input",
    "user-provided-history",
    "provider-sandbox-evidence",
  ]),
  statement: z.string().trim().min(1).max(500),
});
export type ReconsiderationEvidence = z.infer<
  typeof reconsiderationEvidenceSchema
>;

export const requestedFenceChangeSchema = z.object({
  field: stableAuthorityIdentifierSchema,
  currentValue: z.string().trim().min(1).max(240),
  proposedValue: z.string().trim().min(1).max(240),
});
export type RequestedFenceChange = z.infer<
  typeof requestedFenceChangeSchema
>;

export const reconsiderationRequestSchema = z
  .object({
    schemaVersion: z.literal(TASKFENCE_SCHEMA_VERSION),
    requestId: z.string().trim().min(1).max(120),
    fenceId: z.string().trim().min(1).max(120),
    triggeringActionId: z.string().trim().min(1).max(120),
    requestKind: z.enum([
      "optional-protection",
      "limit-change",
      "scope-change",
      "deadline-change",
      "other",
    ]),
    title: z.string().trim().min(1).max(160),
    explanation: z.string().trim().min(1).max(1_000),
    expectedBenefit: z.string().trim().min(1).max(500),
    riskTradeoff: z.string().trim().min(1).max(500),
    evidence: z.array(reconsiderationEvidenceSchema).max(8).default([]),
    proposedFenceChanges: z.array(requestedFenceChangeSchema).min(1).max(8),
    requestedAt: isoTimestampSchema,
    expiresAt: isoTimestampSchema,
    status: z.literal("awaiting-user"),
    authorityEffect: z.literal("none-until-user-approves-a-new-fence"),
  })
  .superRefine((candidateRequest, refinementContext) => {
    if (
      Date.parse(candidateRequest.expiresAt) <=
      Date.parse(candidateRequest.requestedAt)
    ) {
      refinementContext.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "A reconsideration request must expire after it is created.",
      });
    }
  });
export type ReconsiderationRequest = z.infer<
  typeof reconsiderationRequestSchema
>;

/**
 * Even an approval cannot mutate the original Fence. The trusted broker must
 * compile, display, and activate a replacement Fence with its own identifier.
 * The original denied action remains denied evidence forever.
 */
export const reconsiderationResolutionSchema = z
  .object({
    schemaVersion: z.literal(TASKFENCE_SCHEMA_VERSION),
    requestId: z.string().trim().min(1).max(120),
    originalFenceId: z.string().trim().min(1).max(120),
    resolution: z.enum(["declined", "approved-new-fence"]),
    replacementFenceId: z.string().trim().min(1).max(120).optional(),
    resolvedAt: isoTimestampSchema,
    originalDeniedActionRemainsDenied: z.literal(true),
  })
  .superRefine((candidateResolution, refinementContext) => {
    const replacementIsRequired =
      candidateResolution.resolution === "approved-new-fence";
    const replacementWasProvided =
      candidateResolution.replacementFenceId !== undefined;

    if (replacementIsRequired !== replacementWasProvided) {
      refinementContext.addIssue({
        code: "custom",
        path: ["replacementFenceId"],
        message:
          "Only an approval may name the required replacement Fence identifier.",
      });
    }

    if (
      candidateResolution.replacementFenceId ===
      candidateResolution.originalFenceId
    ) {
      refinementContext.addIssue({
        code: "custom",
        path: ["replacementFenceId"],
        message: "An approved reconsideration must create a new Fence.",
      });
    }
  });
export type ReconsiderationResolution = z.infer<
  typeof reconsiderationResolutionSchema
>;
