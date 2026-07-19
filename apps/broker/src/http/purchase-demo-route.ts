import { PurchaseDemoRunService } from "../demo/purchase-run-service";
import {
  readPublicDemoClientAddress,
  readPublicDemoClientIdentifier,
} from "../public-demo/client-identifier";
import type { PublicDemoProtectionConfiguration } from "../public-demo/configuration";
import { PublicDemoSecurityEventPublisher } from "../public-demo/security-events";
import {
  PublicDemoRequestGate,
  type PublicDemoAdmissionLease,
} from "../public-demo/request-gate";
import { PublicDemoTurnstileVerifier } from "../public-demo/turnstile-verifier";
import {
  createCorsHeaders,
  requestOriginIsAllowed,
} from "./cors";
import {
  readBoundedJsonRequestBody,
  TaskFenceRequestBodyError,
} from "./read-bounded-json-body";
import { publicPurchaseDemoRequestEnvelopeSchema } from "./public-purchase-demo-request";

function createAdmittedRequestHeaders(input: {
  corsHeaders: Headers;
  admissionLease: PublicDemoAdmissionLease;
}): Headers {
  const responseHeaders = new Headers(input.corsHeaders);
  responseHeaders.set("RateLimit-Limit", String(input.admissionLease.requestLimit));
  responseHeaders.set(
    "RateLimit-Remaining",
    String(input.admissionLease.remainingClientRequests),
  );
  responseHeaders.set(
    "RateLimit-Reset",
    String(input.admissionLease.clientWindowResetAfterSeconds),
  );
  return responseHeaders;
}

export async function handlePurchaseDemoRunRequest(input: {
  request: Request;
  allowedWebOrigins: readonly string[];
  purchaseDemoRunService: PurchaseDemoRunService;
  publicDemoProtectionConfiguration: PublicDemoProtectionConfiguration;
  publicDemoRequestGate: PublicDemoRequestGate;
  publicDemoTurnstileVerifier: PublicDemoTurnstileVerifier;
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
        "A request attempted to call the public purchase route without the exact approved browser origin.",
    });
    return Response.json(
      { error: "This browser origin is not allowed to call the TaskFence broker." },
      { status: 403, headers: corsHeaders },
    );
  }

  if (!input.publicDemoProtectionConfiguration.publicDemoEnabled) {
    const rejectionHeaders = new Headers(corsHeaders);
    rejectionHeaders.set("Retry-After", "60");
    return Response.json(
      {
        error:
          "The public TaskFence demonstration is temporarily disabled by its operator safety switch.",
        reasonCode: "PUBLIC_DEMO_DISABLED",
      },
      { status: 503, headers: rejectionHeaders },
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
          "A public purchase request exceeded the configured TaskFence body-size ceiling.",
      });
    }
    return Response.json(
      {
        error:
          requestBodyError instanceof TaskFenceRequestBodyError
            ? requestBodyError.message
            : "The request body could not be read safely.",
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

  const parsedRequest =
    publicPurchaseDemoRequestEnvelopeSchema.safeParse(candidateRequest);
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

  const candidateTurnstileToken = parsedRequest.data.turnstileToken ?? null;
  const turnstileDecision = await input.publicDemoTurnstileVerifier.verify({
    token: candidateTurnstileToken,
    clientAddress: readPublicDemoClientAddress(input.request),
  });
  if (!turnstileDecision.verified) {
    return Response.json(
      {
        error:
          "Browser verification failed. Please refresh the verification and try again.",
        reasonCode: turnstileDecision.reasonCode,
      },
      { status: 403, headers: corsHeaders },
    );
  }

  /*
   * Only a schema-valid, Cloudflare-verified browser request may consume the
   * persistent daily provider budget. This keeps bot failures outside the paid
   * execution allowance while the separate edge limit bounds Siteverify use.
   */
  const admission = input.publicDemoRequestGate.tryAcquire(
    readPublicDemoClientIdentifier(input.request),
  );
  if (!admission.allowed) {
    const rejectionHeaders = new Headers(corsHeaders);
    rejectionHeaders.set("Retry-After", String(admission.retryAfterSeconds));
    return Response.json(
      {
        error: admission.humanReason,
        reasonCode: admission.reasonCode,
      },
      { status: admission.httpStatus, headers: rejectionHeaders },
    );
  }

  const responseHeaders = createAdmittedRequestHeaders({
    corsHeaders,
    admissionLease: admission,
  });

  try {
    const {
      turnstileToken: _verifiedSingleUseTurnstileToken,
      ...trustedPurchaseDemoRunRequest
    } = parsedRequest.data;
    const runResponse =
      await input.purchaseDemoRunService.executePurchaseDemoRun(
        trustedPurchaseDemoRunRequest,
      );
    return Response.json(runResponse, {
      status: runResponse.status === "failed" ? 500 : 200,
      headers: responseHeaders,
    });
  } finally {
    admission.release();
  }
}
