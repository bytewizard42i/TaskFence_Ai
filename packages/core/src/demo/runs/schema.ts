import { z } from "zod";
import { decisionSchema } from "../../schema";
import { fenceMeterSnapshotSchema } from "../../ledger/schema";
import { purchasePresetSelectionsSchema } from "../../presets/purchase-compiler";
import { signedTaskFenceReceiptSchema } from "../../receipts/schema";

export const demoRunEventToneSchema = z.enum([
  "neutral",
  "allow",
  "deny",
  "evidence",
]);
export type DemoRunEventTone = z.infer<typeof demoRunEventToneSchema>;

/**
 * These events are the safe public projection of a run. They explain what the
 * agent requested and what TaskFence proved without exposing raw prompts,
 * credentials, nonces, or unrestricted provider responses.
 */
export const demoRunEventSchema = z.object({
  eventId: z.string().trim().min(1).max(180),
  protocolLabel: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(160),
  agentActivity: z.string().trim().min(1).max(1_000),
  plainLanguageExplanation: z.string().trim().min(1).max(1_000),
  tone: demoRunEventToneSchema,
});
export type DemoRunEvent = z.infer<typeof demoRunEventSchema>;

export const purchaseDemoRunRequestSchema = z.object({
  presetId: z.literal("buy-an-item"),
  selections: purchasePresetSelectionsSchema,
  testParameterBreach: z.boolean().default(false),
});
export type PurchaseDemoRunRequest = z.infer<
  typeof purchaseDemoRunRequestSchema
>;

export const purchaseAgentEvidenceSchema = z.object({
  source: z.enum(["openai-agents-sdk", "deterministic-fixture"]),
  model: z.string().trim().min(1).max(180),
  responseId: z.string().trim().min(1).max(180).nullable(),
  requestCount: z.number().int().nonnegative().max(12),
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  totalTokens: z.number().int().nonnegative(),
  proposalCount: z.number().int().nonnegative().max(3),
  finalSummary: z.string().trim().min(1).max(500),
});
export type PurchaseAgentEvidence = z.infer<
  typeof purchaseAgentEvidenceSchema
>;

export const purchaseRunTruthLabelSchema = z.enum([
  "REAL TASKFENCE POLICY AND LEDGER - REAL OPENAI AGENT - SIMULATED PROVIDER - NO MONEY MOVES",
  "REAL TASKFENCE POLICY AND LEDGER - DETERMINISTIC AGENT FIXTURE - SIMULATED PROVIDER - NO MONEY MOVES",
  "REAL TASKFENCE POLICY AND LEDGER - REAL OPENAI AGENT - STRIPE SANDBOX - NO REAL MONEY MOVES",
  "REAL TASKFENCE POLICY AND LEDGER - DETERMINISTIC AGENT FIXTURE - STRIPE SANDBOX - NO REAL MONEY MOVES",
]);

export const purchaseDemoRunResponseSchema = z.object({
  runId: z.string().trim().min(1).max(120),
  fenceId: z.string().trim().min(1).max(120),
  status: z.enum(["completed", "denied", "failed"]),
  runSource: z.literal("local-taskfence-broker"),
  truthLabel: purchaseRunTruthLabelSchema,
  agentEvidence: purchaseAgentEvidenceSchema.optional(),
  allowedActionDecision: decisionSchema,
  overreachDecision: decisionSchema.optional(),
  providerExecutionCount: z.number().int().nonnegative(),
  deniedActionReachedProvider: z.boolean(),
  meterSnapshot: fenceMeterSnapshotSchema,
  sanitizedOutput: z.unknown().optional(),
  signedReceipt: signedTaskFenceReceiptSchema.optional(),
  receiptVerified: z.boolean().optional(),
  events: z.array(demoRunEventSchema).min(1).max(32),
});
export type PurchaseDemoRunResponse = z.infer<
  typeof purchaseDemoRunResponseSchema
>;

export const purchaseDemoRunControlActionSchema = z.enum([
  "pause",
  "resume",
  "revoke",
]);
export type PurchaseDemoRunControlAction = z.infer<
  typeof purchaseDemoRunControlActionSchema
>;

export const purchaseDemoRunControlRequestSchema = z.object({
  action: purchaseDemoRunControlActionSchema,
});
export type PurchaseDemoRunControlRequest = z.infer<
  typeof purchaseDemoRunControlRequestSchema
>;

export const purchaseDemoRunControlResponseSchema = z.object({
  runId: z.string().trim().min(1).max(120),
  fenceId: z.string().trim().min(1).max(120),
  action: purchaseDemoRunControlActionSchema,
  meterSnapshot: fenceMeterSnapshotSchema,
  truthLabel: z.literal("REAL TASKFENCE LEDGER LIFECYCLE TRANSITION"),
});
export type PurchaseDemoRunControlResponse = z.infer<
  typeof purchaseDemoRunControlResponseSchema
>;
