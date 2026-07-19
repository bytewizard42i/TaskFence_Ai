import {
  purchaseDemoRunControlRequestSchema,
  type PurchaseDemoRunControlAction,
} from "@taskfence/core";
import { PurchaseDemoRunService } from "../demo/purchase-run-service";
import type { PublicDemoProtectionConfiguration } from "../public-demo/configuration";
import { PublicDemoSecurityEventPublisher } from "../public-demo/security-events";
import {
  createCorsHeaders,
  requestOriginIsAllowed,
} from "./cors";
import {
  readBoundedJsonRequestBody,
  TaskFenceRequestBodyError,
} from "./read-bounded-json-body";

export async function handlePurchaseDemoControlRequest(input: {
  request: Request;
  runId: string;
  allowedWebOrigins: readonly string[];
  purchaseDemoRunService: PurchaseDemoRunService;
  publicDemoProtectionConfiguration: PublicDemoProtectionConfiguration;
  securityEventPublisher: PublicDemoSecurityEventPublisher;
}): Promise<Response> {
  const corsHeaders = createCorsHeaders(input.request, input.allowedWebOrigins);
  if (
    !requestOriginIsAllowed(
      input.request,
      input.allowedWebOrigins,
      input.publicDemoProtectionConfiguration.requireExactBrowserOrigin,
    )
  ) {
    input.securityEventPublisher.publish({
      eventType: "invalid-browser-origin",
      severity: "warning",
      occurredAt: new Date(),
      summary:
        "A request attempted to call the public lifecycle route without the exact approved browser origin.",
    });
    return Response.json(
      { error: "This browser origin is not allowed to control the TaskFence broker." },
      { status: 403, headers: corsHeaders },
    );
  }

  let candidateRequest: unknown;
  try {
    candidateRequest = await readBoundedJsonRequestBody(
      input.request,
      input.publicDemoProtectionConfiguration.maximumRequestBodyBytes,
    );
  } catch (requestBodyError) {
    if (
      requestBodyError instanceof TaskFenceRequestBodyError &&
      requestBodyError.httpStatus === 413
    ) {
      input.securityEventPublisher.publish({
        eventType: "oversized-request-body",
        severity: "warning",
        occurredAt: new Date(),
        summary:
          "A public lifecycle request exceeded the configured TaskFence body-size ceiling.",
      });
    }
    return Response.json(
      {
        error:
          requestBodyError instanceof TaskFenceRequestBodyError
            ? requestBodyError.message
            : "The lifecycle request body could not be read safely.",
      },
      {
        status:
          requestBodyError instanceof TaskFenceRequestBodyError
            ? requestBodyError.httpStatus
            : 400,
        headers: corsHeaders,
      },
    );
  }

  const parsedRequest = purchaseDemoRunControlRequestSchema.strict().safeParse(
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
