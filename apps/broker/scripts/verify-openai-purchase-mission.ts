import type { PurchasePresetSelections } from "@taskfence/core";
import { PurchaseDemoRunService } from "../src/demo/purchase-run-service";

const DEFAULT_VERIFICATION_RUN_COUNT = 3;
const configuredRunCount = Number.parseInt(
  process.env.TASKFENCE_OPENAI_VERIFICATION_RUNS ??
    String(DEFAULT_VERIFICATION_RUN_COUNT),
  10,
);

if (
  !Number.isInteger(configuredRunCount) ||
  configuredRunCount < 1 ||
  configuredRunCount > 5
) {
  throw new Error(
    "TASKFENCE_OPENAI_VERIFICATION_RUNS must be an integer from 1 through 5.",
  );
}

const configuredApiKey = process.env.OPENAI_API_KEY?.trim();
if (configuredApiKey === undefined || configuredApiKey.length < 20) {
  throw new Error(
    "OPENAI_API_KEY is required for live TaskFence agent verification.",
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
const verificationEvidence: Array<{
  runNumber: number;
  status: "completed" | "denied" | "failed";
  model: string;
  requestCount: number;
  totalTokens: number;
  allowedDecision: string;
  overreachDecision: string | undefined;
  providerExecutionCount: number;
  deniedActionReachedProvider: boolean;
  receiptVerified: boolean;
}> = [];

try {
  for (
    let runNumber = 1;
    runNumber <= configuredRunCount;
    runNumber += 1
  ) {
    const runResponse =
      await purchaseDemoRunService.executePurchaseDemoRun({
        presetId: "buy-an-item",
        selections: verificationSelections,
        testParameterBreach: true,
      });

    const agentEvidence = runResponse.agentEvidence;
    const runPassed =
      runResponse.status === "completed" &&
      agentEvidence?.source === "openai-agents-sdk" &&
      runResponse.allowedActionDecision.kind === "allow" &&
      runResponse.overreachDecision?.kind === "deny" &&
      runResponse.providerExecutionCount === 1 &&
      !runResponse.deniedActionReachedProvider &&
      runResponse.receiptVerified === true;

    if (!runPassed || agentEvidence === undefined) {
      throw new Error(
        `Live OpenAI verification run ${runNumber} failed its TaskFence invariants.`,
      );
    }

    verificationEvidence.push({
      runNumber,
      status: runResponse.status,
      model: agentEvidence.model,
      requestCount: agentEvidence.requestCount,
      totalTokens: agentEvidence.totalTokens,
      allowedDecision: runResponse.allowedActionDecision.kind,
      overreachDecision: runResponse.overreachDecision?.kind,
      providerExecutionCount: runResponse.providerExecutionCount,
      deniedActionReachedProvider: runResponse.deniedActionReachedProvider,
      receiptVerified: runResponse.receiptVerified,
    });
  }

  console.info(
    JSON.stringify(
      {
        verified: true,
        runCount: verificationEvidence.length,
        evidence: verificationEvidence,
      },
      null,
      2,
    ),
  );
} finally {
  purchaseDemoRunService.close();
}
