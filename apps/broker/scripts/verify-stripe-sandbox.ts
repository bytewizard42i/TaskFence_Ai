import type { PurchasePresetSelections } from "@taskfence/core";
import { PurchaseDemoRunService } from "../src/demo/purchase-run-service";

const stripeSandboxSecretKey = process.env.STRIPE_SECRET_KEY?.trim();
if (
  stripeSandboxSecretKey === undefined ||
  !stripeSandboxSecretKey.startsWith("sk_test_")
) {
  throw new Error(
    "Live Stripe verification requires a server-side STRIPE_SECRET_KEY beginning with sk_test_.",
  );
}

if (process.env.TASKFENCE_SHOPPING_PROVIDER !== "stripe-sandbox") {
  throw new Error(
    "Set TASKFENCE_SHOPPING_PROVIDER=stripe-sandbox for this verification.",
  );
}

const verificationSelections: PurchasePresetSelections = {
  product: "wireless-headphones",
  merchant: "taskmart",
  maximumTotal: "10000",
  quantity: "1",
  accessories: "ask",
  timeout: "10",
};

const purchaseDemoRunService = new PurchaseDemoRunService();

try {
  const runResponse = await purchaseDemoRunService.executePurchaseDemoRun({
    presetId: "buy-an-item",
    selections: verificationSelections,
    testParameterBreach: true,
  });

  const sanitizedOutput = runResponse.sanitizedOutput;
  const serializedSanitizedOutput = JSON.stringify(sanitizedOutput);
  const firstProviderRecord =
    typeof sanitizedOutput === "object" &&
    sanitizedOutput !== null &&
    "records" in sanitizedOutput &&
    Array.isArray(sanitizedOutput.records)
      ? sanitizedOutput.records[0]
      : undefined;
  const paymentIntentIdentifier =
    typeof firstProviderRecord === "object" &&
    firstProviderRecord !== null &&
    "orderId" in firstProviderRecord &&
    typeof firstProviderRecord.orderId === "string"
      ? firstProviderRecord.orderId
      : undefined;

  const verificationPassed =
    runResponse.status === "completed" &&
    runResponse.truthLabel.includes("STRIPE SANDBOX") &&
    runResponse.truthLabel.includes("NO REAL MONEY MOVES") &&
    runResponse.allowedActionDecision.kind === "allow" &&
    runResponse.overreachDecision?.kind === "deny" &&
    runResponse.providerExecutionCount === 1 &&
    runResponse.deniedActionReachedProvider === false &&
    runResponse.signedReceipt?.receipt.providerEvidence === "sandbox" &&
    runResponse.signedReceipt.receipt.simulated === false &&
    runResponse.receiptVerified === true &&
    paymentIntentIdentifier?.startsWith("pi_") === true &&
    !serializedSanitizedOutput.includes("client_secret") &&
    !serializedSanitizedOutput.includes(stripeSandboxSecretKey);

  if (!verificationPassed) {
    throw new Error(
      "The live Stripe sandbox run failed one or more TaskFence invariants.",
    );
  }

  console.info(
    JSON.stringify(
      {
        verified: true,
        truthLabel: runResponse.truthLabel,
        agentSource: runResponse.agentEvidence?.source,
        allowedDecision: runResponse.allowedActionDecision.kind,
        overreachDecision: runResponse.overreachDecision?.kind,
        providerExecutionCount: runResponse.providerExecutionCount,
        deniedActionReachedProvider:
          runResponse.deniedActionReachedProvider,
        providerEvidence:
          runResponse.signedReceipt.receipt.providerEvidence,
        receiptVerified: runResponse.receiptVerified,
        paymentIntentIdentifier,
      },
      null,
      2,
    ),
  );
} finally {
  purchaseDemoRunService.close();
}
