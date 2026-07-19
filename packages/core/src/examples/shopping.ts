import {
  TASKFENCE_SCHEMA_VERSION,
  actionEnvelopeSchema,
  fenceSchema,
  type ActionEnvelope,
  type Fence,
  type TaskFenceMode,
} from "../schema";

export const SHOPPING_SCOPE = "pay:retail:purchase";
export const DEMO_GROCERY_MERCHANT = "merchant:taskmart-demo";
export const DEMO_SHOPPING_PROVIDER = "provider:taskmart-demo";
export const DEMO_SHOPPING_RESOURCE = "product:wireless-headphones";
export const DEMO_SHOPPING_PURPOSE = "purchase:user-selected-item";

export function createShoppingFence(
  now: Date,
  mode: TaskFenceMode = "demoLand",
): Fence {
  const expiresAt = new Date(now.getTime() + 30 * 60 * 1_000).toISOString();

  return fenceSchema.parse({
    schemaVersion: TASKFENCE_SCHEMA_VERSION,
    fenceId: "fence-shopping-demo-001",
    taskId: "task-shopping-demo-001",
    mode,
    agentPublicKey: "demo-agent-public-key",
    purpose: DEMO_SHOPPING_PURPOSE,
    allowedScopes: [SHOPPING_SCOPE],
    allowedProviderIds: [DEMO_SHOPPING_PROVIDER],
    allowedResourceIds: [DEMO_SHOPPING_RESOURCE],
    plainLanguageSummary:
      "Buy groceries only from the approved merchant, spend no more than $25 per action or $75 total, and stop after 30 minutes.",
    currency: "USD",
    perActionCapMinorUnits: "2500",
    cumulativeCapMinorUnits: "7500",
    cumulativeSpentMinorUnits: "0",
    expiresAt,
    allowedCounterparty: DEMO_GROCERY_MERCHANT,
    maxActionCount: 5,
    actionCount: 0,
    approvalMode: "fence-activation",
    status: "active",
  });
}

export function createShoppingAction(now: Date): ActionEnvelope {
  return actionEnvelopeSchema.parse({
    schemaVersion: TASKFENCE_SCHEMA_VERSION,
    actionId: "action-shopping-demo-001",
    fenceId: "fence-shopping-demo-001",
    taskId: "task-shopping-demo-001",
    agentPublicKey: "demo-agent-public-key",
    purpose: DEMO_SHOPPING_PURPOSE,
    scope: SHOPPING_SCOPE,
    providerId: DEMO_SHOPPING_PROVIDER,
    resourceId: DEMO_SHOPPING_RESOURCE,
    requestedAt: now.toISOString(),
    amountMinorUnits: "1899",
    currency: "USD",
    counterparty: DEMO_GROCERY_MERCHANT,
    createsExternalEffect: true,
    destructive: false,
    idempotencyKey: "idem-shopping-demo-001",
    contextNonce: "nonce-shopping-demo-001",
  });
}
