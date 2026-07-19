import { z } from "zod";

export const simulatedShoppingProductSchema = z.object({
  productSelection: z.enum([
    "wireless-headphones",
    "coffee-maker",
    "running-shoes",
    "groceries",
  ]),
  resourceId: z.string().trim().min(1),
  displayName: z.string().trim().min(1),
  category: z.string().trim().min(1),
  unitPriceMinorUnits: z.string().regex(/^[1-9][0-9]*$/),
});
export type SimulatedShoppingProduct = z.infer<
  typeof simulatedShoppingProductSchema
>;

export const SIMULATED_SHOPPING_CATALOG: SimulatedShoppingProduct[] = [
  {
    productSelection: "wireless-headphones",
    resourceId: "product:wireless-headphones",
    displayName: "Auralite Wireless Headphones",
    category: "audio",
    unitPriceMinorUnits: "7900",
  },
  {
    productSelection: "coffee-maker",
    resourceId: "product:coffee-maker",
    displayName: "Morning Bound Coffee Maker",
    category: "kitchen",
    unitPriceMinorUnits: "4500",
  },
  {
    productSelection: "running-shoes",
    resourceId: "product:running-shoes",
    displayName: "ScopeRunner Training Shoes",
    category: "footwear",
    unitPriceMinorUnits: "8900",
  },
  {
    productSelection: "groceries",
    resourceId: "product:weekly-grocery-basket",
    displayName: "Weekly Grocery Basket",
    category: "grocery",
    unitPriceMinorUnits: "6500",
  },
];

export function requireSimulatedShoppingProduct(
  productSelection: string,
): SimulatedShoppingProduct {
  const selectedProduct = SIMULATED_SHOPPING_CATALOG.find(
    (catalogProduct) => catalogProduct.productSelection === productSelection,
  );

  if (selectedProduct === undefined) {
    throw new Error(`No simulated shopping product exists for ${productSelection}.`);
  }

  return selectedProduct;
}

/**
 * Provider adapters receive stable resource identifiers, not UI selection
 * values. Keeping this lookup separate prevents display-layer naming from
 * becoming part of the provider authorization boundary.
 */
export function requireSimulatedShoppingProductByResourceId(
  resourceId: string,
): SimulatedShoppingProduct {
  const selectedProduct = SIMULATED_SHOPPING_CATALOG.find(
    (catalogProduct) => catalogProduct.resourceId === resourceId,
  );

  if (selectedProduct === undefined) {
    throw new Error(`No simulated shopping product exists for resource ${resourceId}.`);
  }

  return selectedProduct;
}
