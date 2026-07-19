import type {
  ActionEnvelope,
  NormalizedProviderResult,
  ProviderProvenance,
} from "../../index";
import {
  DEMO_SHOPPING_PROVIDER,
  SHOPPING_SCOPE,
} from "../../examples/shopping";
import { requireSimulatedShoppingProductByResourceId } from "./catalog";

export interface ShoppingProviderExecutionEvidence {
  providerOperationId: string;
  actionId: string;
  resourceId: string;
  amountMinorUnits: string;
}

/**
 * DemoLand and RealDeal shopping providers implement this same edge contract.
 * The broker depends on the contract, never on Stripe or fixture-specific SDK
 * details, so changing modes replaces an adapter instead of the architecture.
 */
export interface ShoppingPurchaseProviderAdapter {
  readonly provenance: ProviderProvenance;
  readonly executionCount: number;
  executePurchase(action: ActionEnvelope): Promise<NormalizedProviderResult>;
}

/**
 * DemoLand provider with deterministic inventory and no external side effects.
 * The execution evidence array is also the provider spy used by security tests
 * to prove that denied actions never reached this boundary.
 */
export class SimulatedShoppingProvider
  implements ShoppingPurchaseProviderAdapter
{
  readonly provenance: ProviderProvenance = {
    providerId: DEMO_SHOPPING_PROVIDER,
    displayName: "TaskMart deterministic shopping provider",
    evidenceKind: "simulated",
    createsExternalEffects: false,
    sourceReference: "packages/core/src/providers/shopping/provider.ts",
  };

  private readonly executionEvidence: ShoppingProviderExecutionEvidence[] = [];

  get executionCount(): number {
    return this.executionEvidence.length;
  }

  listExecutionEvidence(): readonly ShoppingProviderExecutionEvidence[] {
    return [...this.executionEvidence];
  }

  async executePurchase(
    action: ActionEnvelope,
  ): Promise<NormalizedProviderResult> {
    if (action.providerId !== DEMO_SHOPPING_PROVIDER) {
      throw new Error("The shopping action names a different provider.");
    }
    if (action.scope !== SHOPPING_SCOPE) {
      throw new Error("The shopping provider accepts only the retail purchase scope.");
    }

    const selectedProduct = requireSimulatedShoppingProductByResourceId(
      action.resourceId,
    );
    const requestedAmountMinorUnits = action.amountMinorUnits;
    if (requestedAmountMinorUnits === undefined) {
      throw new Error("A shopping purchase requires an explicit amount.");
    }

    const providerOperationId = `taskmart-order-${action.actionId}`;
    this.executionEvidence.push({
      providerOperationId,
      actionId: action.actionId,
      resourceId: action.resourceId,
      amountMinorUnits: requestedAmountMinorUnits,
    });

    return {
      providerId: DEMO_SHOPPING_PROVIDER,
      classification: "private",
      records: [
        {
          orderId: providerOperationId,
          item: selectedProduct.displayName,
          priceMinorUnits: requestedAmountMinorUnits,
          merchant: action.counterparty,
          status: "simulated-complete",
          internalToken: `never-disclose-${action.contextNonce}`,
        },
      ],
      secretFields: ["internalToken"],
      personalDataFields: [],
    };
  }
}
