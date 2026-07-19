import { purchaseDemoRunRequestSchema } from "@taskfence/core";
import { PurchaseDemoRunService } from "../demo/purchase-run-service";
import {
  createCorsHeaders,
  requestOriginIsAllowed,
} from "./cors";

export async function handlePurchaseDemoRunRequest(input: {
  request: Request;
  allowedWebOrigin: string;
  purchaseDemoRunService: PurchaseDemoRunService;
}): Promise<Response> {
  const corsHeaders = createCorsHeaders(input.request, input.allowedWebOrigin);
  if (!requestOriginIsAllowed(input.request, input.allowedWebOrigin)) {
    return Response.json(
      { error: "This browser origin is not allowed to call the TaskFence broker." },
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

  const parsedRequest = purchaseDemoRunRequestSchema.safeParse(candidateRequest);
  if (!parsedRequest.success) {
    return Response.json(
      {
        error: "The purchase demo request failed schema validation.",
        issues: parsedRequest.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400, headers: corsHeaders },
    );
  }

  const runResponse =
    await input.purchaseDemoRunService.executePurchaseDemoRun(parsedRequest.data);
  return Response.json(runResponse, {
    status: runResponse.status === "failed" ? 500 : 200,
    headers: corsHeaders,
  });
}
