import {
  purchaseDemoRunControlRequestSchema,
  type PurchaseDemoRunControlAction,
} from "@taskfence/core";
import { PurchaseDemoRunService } from "../demo/purchase-run-service";
import {
  createCorsHeaders,
  requestOriginIsAllowed,
} from "./cors";

export async function handlePurchaseDemoControlRequest(input: {
  request: Request;
  runId: string;
  allowedWebOrigin: string;
  purchaseDemoRunService: PurchaseDemoRunService;
}): Promise<Response> {
  const corsHeaders = createCorsHeaders(input.request, input.allowedWebOrigin);
  if (!requestOriginIsAllowed(input.request, input.allowedWebOrigin)) {
    return Response.json(
      { error: "This browser origin is not allowed to control the TaskFence broker." },
      { status: 403, headers: corsHeaders },
    );
  }

  let candidateRequest: unknown;
  try {
    candidateRequest = await input.request.json();
  } catch {
    return Response.json(
      { error: "The request body must contain valid JSON." },
      { status: 400, headers: corsHeaders },
    );
  }

  const parsedRequest = purchaseDemoRunControlRequestSchema.safeParse(
    candidateRequest,
  );
  if (!parsedRequest.success) {
    return Response.json(
      { error: "The lifecycle control request failed schema validation." },
      { status: 400, headers: corsHeaders },
    );
  }

  try {
    const controlResponse = input.purchaseDemoRunService.controlPurchaseDemoRun(
      input.runId,
      parsedRequest.data.action as PurchaseDemoRunControlAction,
    );
    return Response.json(controlResponse, { headers: corsHeaders });
  } catch (controlError) {
    return Response.json(
      {
        error:
          controlError instanceof Error
            ? controlError.message
            : "The lifecycle transition failed closed.",
      },
      { status: 409, headers: corsHeaders },
    );
  }
}
