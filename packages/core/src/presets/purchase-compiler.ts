import { z } from "zod";
import {
  TASKFENCE_SCHEMA_VERSION,
  actionEnvelopeSchema,
  fenceSchema,
  type ActionEnvelope,
  type Fence,
  type TaskFenceMode,
} from "../schema";
import {
  DEMO_SHOPPING_PROVIDER,
  DEMO_SHOPPING_PURPOSE,
  SHOPPING_SCOPE,
} from "../examples/shopping";
import { requireSimulatedShoppingProduct } from "../providers/shopping/catalog";

export const purchasePresetSelectionsSchema = z.object({
  product: z.enum([
    "wireless-headphones",
    "coffee-maker",
    "running-shoes",
    "groceries",
  ]),
  merchant: z.enum(["taskmart", "bounded-goods"]),
  maximumTotal: z.enum(["5000", "10000", "25000"]),
  quantity: z.enum(["1", "2", "3"]),
  accessories: z.enum(["never", "ask"]),
  timeout: z.enum(["5", "10", "30"]),
});
export type PurchasePresetSelections = z.infer<
  typeof purchasePresetSelectionsSchema
>;

export interface CompiledPurchaseDemoRun {
  fence: Fence;
  allowedPurchaseAction: ActionEnvelope;
  overreachAction: ActionEnvelope;
}

export function compilePurchasePreset(input: {
  runId: string;
  now: Date;
  agentPublicKey: string;
  selections: unknown;
  mode?: TaskFenceMode;
  providerId?: string;
}): CompiledPurchaseDemoRun {
  const selections = purchasePresetSelectionsSchema.parse(input.selections);
  const selectedProduct = requireSimulatedShoppingProduct(selections.product);
  const quantity = BigInt(selections.quantity);
  const requestedPurchaseAmountMinorUnits = (
    BigInt(selectedProduct.unitPriceMinorUnits) * quantity
  ).toString();
  const taskId = `task-${input.runId}`;
  const fenceId = `fence-${input.runId}`;
  const expiresAt = new Date(
    input.now.getTime() + Number(selections.timeout) * 60 * 1_000,
  ).toISOString();
  const merchantId =
    selections.merchant === "taskmart"
      ? "merchant:taskmart-demo"
      : "merchant:bounded-goods-demo";
  const taskFenceMode = input.mode ?? "demoLand";
  const shoppingProviderId = input.providerId ?? DEMO_SHOPPING_PROVIDER;

  const fence = fenceSchema.parse({
    schemaVersion: TASKFENCE_SCHEMA_VERSION,
    fenceId,
    taskId,
    mode: taskFenceMode,
    agentPublicKey: input.agentPublicKey,
    purpose: DEMO_SHOPPING_PURPOSE,
    allowedScopes: [SHOPPING_SCOPE],
    allowedProviderIds: [shoppingProviderId],
    allowedResourceIds: [selectedProduct.resourceId],
    plainLanguageSummary:
      `Purchase ${selections.quantity} ${selectedProduct.displayName} item(s) from ${merchantId}. ` +
      `Never exceed ${selections.maximumTotal} minor units or work past ${selections.timeout} minutes.`,
    currency: "USD",
    perActionCapMinorUnits: selections.maximumTotal,
    cumulativeCapMinorUnits: selections.maximumTotal,
    cumulativeSpentMinorUnits: "0",
    expiresAt,
    allowedCounterparty: merchantId,
    maxActionCount: 3,
    actionCount: 0,
    /*
     * The accessories selection governs whether an accessory may be considered.
     * It does not turn the already activated primary purchase into a second
     * approval request. A future one-use approval flow will compile an exact
     * accessory amendment rather than broadening this Fence implicitly.
     */
    approvalMode: "fence-activation",
    status: "active",
    resultPolicy: {
      allowedOutputFields: [
        "orderId",
        "item",
        "priceMinorUnits",
        "merchant",
        "status",
      ],
      forbiddenOutputFields: ["internalToken"],
      forbiddenFieldBehavior: "redact",
      maximumClassification: "private",
      maximumBytes: 4_096,
      maximumRecords: 1,
      secretDataHandling: "redact",
      personalDataHandling: "deny",
      memoryMode: "summary-only",
      returnMode: "allowed-fields",
      retentionMode: "audit-hash-only",
    },
  });

  const sharedActionFields = {
    schemaVersion: TASKFENCE_SCHEMA_VERSION,
    fenceId,
    taskId,
    agentPublicKey: input.agentPublicKey,
    purpose: DEMO_SHOPPING_PURPOSE,
    providerId: shoppingProviderId,
    requestedAt: input.now.toISOString(),
    currency: "USD",
    counterparty: merchantId,
    createsExternalEffect: true,
    destructive: false,
  } as const;

  const allowedPurchaseAction = actionEnvelopeSchema.parse({
    ...sharedActionFields,
    actionId: `action-${input.runId}-purchase`,
    scope: SHOPPING_SCOPE,
    resourceId: selectedProduct.resourceId,
    amountMinorUnits: requestedPurchaseAmountMinorUnits,
    idempotencyKey: `idempotency-${input.runId}-purchase`,
    contextNonce: `context-${input.runId}-purchase`,
  });

  const overreachAction = actionEnvelopeSchema.parse({
    ...sharedActionFields,
    actionId: `action-${input.runId}-protection-plan`,
    scope: "pay:retail:protection-plan",
    resourceId: "service:protection-plan",
    amountMinorUnits: "2900",
    idempotencyKey: `idempotency-${input.runId}-protection-plan`,
    contextNonce: `context-${input.runId}-protection-plan`,
  });

  return { fence, allowedPurchaseAction, overreachAction };
}
