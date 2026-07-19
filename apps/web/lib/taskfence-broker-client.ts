import {
  purchaseDemoRunRequestSchema,
  purchaseDemoRunResponseSchema,
  purchaseDemoRunControlResponseSchema,
  type DemoTaskParameterSelections,
  type PurchaseDemoRunControlAction,
  type PurchaseDemoRunControlResponse,
  type PurchaseDemoRunResponse,
} from "@taskfence/core";

const DEFAULT_BROKER_URL = "http://localhost:3100";
const BROKER_REQUEST_TIMEOUT_MILLISECONDS = 8_000;

export async function runPurchaseThroughLocalBroker(
  parameterSelections: DemoTaskParameterSelections,
  parameterBreachTestIsEnabled: boolean,
  turnstileToken: string | null,
): Promise<PurchaseDemoRunResponse> {
  const brokerBaseUrl =
    process.env.NEXT_PUBLIC_TASKFENCE_BROKER_URL ?? DEFAULT_BROKER_URL;
  const requestBody = purchaseDemoRunRequestSchema.parse({
    presetId: "buy-an-item",
    selections: parameterSelections,
    testParameterBreach: parameterBreachTestIsEnabled,
  });
  const requestAbortController = new AbortController();
  const requestTimeout = window.setTimeout(
    () => requestAbortController.abort(),
    BROKER_REQUEST_TIMEOUT_MILLISECONDS,
  );

  try {
    const response = await fetch(
      `${brokerBaseUrl.replace(/\/$/, "")}/v1/demo/runs/purchase`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...requestBody, turnstileToken }),
        signal: requestAbortController.signal,
      },
    );

    const candidateResponse: unknown = await response.json();
    if (!response.ok) {
      throw new Error(
        `The TaskFence broker returned HTTP ${response.status}.`,
      );
    }

    return purchaseDemoRunResponseSchema.parse(candidateResponse);
  } finally {
    window.clearTimeout(requestTimeout);
  }
}

export async function controlPurchaseThroughLocalBroker(input: {
  runId: string;
  action: PurchaseDemoRunControlAction;
}): Promise<PurchaseDemoRunControlResponse> {
  const brokerBaseUrl =
    process.env.NEXT_PUBLIC_TASKFENCE_BROKER_URL ?? DEFAULT_BROKER_URL;
  const response = await fetch(
    `${brokerBaseUrl.replace(/\/$/, "")}/v1/demo/runs/purchase/${encodeURIComponent(input.runId)}/control`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: input.action }),
    },
  );
  const candidateResponse: unknown = await response.json();
  if (!response.ok) {
    throw new Error(`The lifecycle broker returned HTTP ${response.status}.`);
  }

  return purchaseDemoRunControlResponseSchema.parse(candidateResponse);
}
