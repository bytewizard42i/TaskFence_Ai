import {
  requireSimulatedShoppingProduct,
  reconsiderationRequestSchema,
  type ReconsiderationRequest,
} from "@taskfence/core";

const PROTECTION_PLAN_COST_MINOR_UNITS = 2_900;
const RECONSIDERATION_WINDOW_MILLISECONDS = 5 * 60 * 1_000;

interface CreateProtectionPlanReconsiderationRequestInput {
  fenceId: string;
  triggeringActionId: string;
  maximumTotalMinorUnits: number;
  productSelection: string;
  quantity: number;
  requestedAt?: Date;
}

/**
 * Builds the public, non-authoritative advice packet shown after TaskFence has
 * already denied the optional protection plan. Parsing the packet through the
 * shared protocol schema keeps DemoLand presentation data compatible with the
 * RealDeal broker endpoint that will replace it.
 */
export function createProtectionPlanReconsiderationRequest(
  input: CreateProtectionPlanReconsiderationRequestInput,
): ReconsiderationRequest {
  const requestedAt = input.requestedAt ?? new Date();
  const expiresAt = new Date(
    requestedAt.getTime() + RECONSIDERATION_WINDOW_MILLISECONDS,
  );
  const selectedProduct = requireSimulatedShoppingProduct(
    input.productSelection,
  );
  const basePurchaseAmountMinorUnits =
    Number(selectedProduct.unitPriceMinorUnits) * input.quantity;
  const exactPurchaseWithProtectionMinorUnits =
    basePurchaseAmountMinorUnits + PROTECTION_PLAN_COST_MINOR_UNITS;
  const moneyLimitMustIncrease =
    exactPurchaseWithProtectionMinorUnits > input.maximumTotalMinorUnits;
  const proposedFenceChanges = [
    ...(moneyLimitMustIncrease
      ? [
          {
            field: "money.maximumTotalMinorUnits",
            currentValue: formatMinorUnits(input.maximumTotalMinorUnits),
            proposedValue: formatMinorUnits(
              exactPurchaseWithProtectionMinorUnits,
            ),
          },
        ]
      : []),
    {
      field: "scope.allowedActions",
      currentValue: "One approved product purchase",
      proposedValue: "Product purchase plus this $29 protection plan",
    },
  ];

  return reconsiderationRequestSchema.parse({
    schemaVersion: "1.0",
    requestId: `reconsider-${crypto.randomUUID()}`,
    fenceId: input.fenceId,
    triggeringActionId: input.triggeringActionId,
    requestKind: "optional-protection",
    title: "Protection plan may be worth reconsidering",
    explanation:
      "The Ai noticed that the selected item is expensive and the optional protection plan could reduce replacement risk. TaskFence still stopped it because the current Fence does not authorize extras.",
    expectedBenefit:
      "Adds accidental-damage coverage to the selected purchase for $29.00.",
    riskTradeoff:
      moneyLimitMustIncrease
        ? `Raises the maximum permitted total only to the exact combined price, ${formatMinorUnits(exactPurchaseWithProtectionMinorUnits)}, and expands scope to one specific protection-plan action.`
        : "The existing money ceiling already covers the combined price, but scope would expand to one specific protection-plan action.",
    evidence: [
      {
        source: "current-task-input",
        statement:
          "The selected item is priced high enough that the optional coverage may be useful.",
      },
    ],
    proposedFenceChanges,
    requestedAt: requestedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    status: "awaiting-user",
    authorityEffect: "none-until-user-approves-a-new-fence",
  });
}

function formatMinorUnits(amountMinorUnits: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amountMinorUnits / 100);
}
