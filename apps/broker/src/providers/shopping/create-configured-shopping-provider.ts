import {
  ProviderUnavailableError,
  SimulatedShoppingProvider,
  type ShoppingPurchaseProviderAdapter,
} from "@taskfence/core";
import { StripeSandboxShoppingProvider } from "./stripe/stripe-sandbox-shopping-provider";

export type ShoppingProviderSelection = "simulated" | "stripe-sandbox";

export interface ShoppingProviderEnvironment {
  [environmentVariableName: string]: string | undefined;
  TASKFENCE_SHOPPING_PROVIDER?: string;
  STRIPE_SECRET_KEY?: string;
}

/**
 * Provider selection is explicit. Merely adding a credential cannot turn a
 * DemoLand process into an external sandbox integration by accident.
 */
export function createConfiguredShoppingProvider(
  environment: ShoppingProviderEnvironment = process.env,
): ShoppingPurchaseProviderAdapter {
  const selectedProvider =
    environment.TASKFENCE_SHOPPING_PROVIDER?.trim() || "simulated";

  if (selectedProvider === "simulated") {
    return new SimulatedShoppingProvider();
  }

  if (selectedProvider !== "stripe-sandbox") {
    throw new ProviderUnavailableError(
      "Shopping provider",
      "TASKFENCE_SHOPPING_PROVIDER must be simulated or stripe-sandbox.",
    );
  }

  const stripeSandboxSecretKey = environment.STRIPE_SECRET_KEY?.trim();
  if (stripeSandboxSecretKey === undefined || stripeSandboxSecretKey === "") {
    throw new ProviderUnavailableError(
      "Stripe sandbox",
      "Set STRIPE_SECRET_KEY only in the broker's server-side environment.",
    );
  }

  return new StripeSandboxShoppingProvider({ stripeSandboxSecretKey });
}
