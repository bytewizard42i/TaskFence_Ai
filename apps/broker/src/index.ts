import {
  createShoppingFence,
  evaluateUntrustedAction,
  modeTruthLabel,
} from "@taskfence/core";
import { PurchaseDemoRunService } from "./demo/purchase-run-service";
import { createCorsHeaders, readAllowedWebOrigins } from "./http/cors";
import { handlePurchaseDemoRunRequest } from "./http/purchase-demo-route";
import { handlePurchaseDemoControlRequest } from "./http/purchase-demo-control-route";
import { readPublicDemoProtectionConfiguration } from "./public-demo/configuration";
import {
  InMemoryPublicDemoSecurityStore,
  SqlitePublicDemoSecurityStore,
} from "./public-demo/security-store";
import { PublicDemoSecurityEventPublisher } from "./public-demo/security-events";
import { PublicDemoSecurityMonitor } from "./public-demo/security-monitor";
import { readPublicDemoSecurityAlertConfiguration } from "./public-demo/security-alert-configuration";
import { PublicDemoSecurityAlertDispatcher } from "./public-demo/security-alert-dispatcher";
import { PublicDemoRequestGate } from "./public-demo/request-gate";
import { readPublicDemoTurnstileConfiguration } from "./public-demo/turnstile-configuration";
import { PublicDemoTurnstileVerifier } from "./public-demo/turnstile-verifier";
import { TaskFenceSafeStructuredLogger } from "./observability/safe-structured-logger";
import { VerifiedClientMilestoneTracker } from "./public-demo/verified-client-milestone-tracker";

const configuredPort = Number.parseInt(
  process.env.TASKFENCE_BROKER_PORT ?? "3100",
  10,
);

if (!Number.isInteger(configuredPort) || configuredPort < 1 || configuredPort > 65_535) {
  throw new Error("TASKFENCE_BROKER_PORT must be an integer from 1 through 65535.");
}

const allowedWebOrigins = readAllowedWebOrigins();
const purchaseDemoRunService = new PurchaseDemoRunService();
const publicDemoProtectionConfiguration =
  readPublicDemoProtectionConfiguration();
const publicDemoSecurityStore =
  publicDemoProtectionConfiguration.dailyBudgetDatabasePath === null
    ? new InMemoryPublicDemoSecurityStore()
    : new SqlitePublicDemoSecurityStore(
        publicDemoProtectionConfiguration.dailyBudgetDatabasePath,
      );
const publicDemoSecurityEventPublisher =
  new PublicDemoSecurityEventPublisher();
new PublicDemoSecurityMonitor({
  publisher: publicDemoSecurityEventPublisher,
  securityStore: publicDemoSecurityStore,
  warningEventsBeforeCircuitTrip:
    publicDemoProtectionConfiguration.warningEventsBeforeCircuitTrip,
  warningWindowMilliseconds:
    publicDemoProtectionConfiguration.warningWindowMilliseconds,
});
const verifiedClientMilestoneTracker = new VerifiedClientMilestoneTracker({
  configuration: publicDemoProtectionConfiguration,
  milestoneStore: publicDemoSecurityStore,
  securityEventPublisher: publicDemoSecurityEventPublisher,
});
const publicDemoSecurityAlertConfiguration =
  readPublicDemoSecurityAlertConfiguration();
new PublicDemoSecurityAlertDispatcher({
  configuration: publicDemoSecurityAlertConfiguration,
  outbox: publicDemoSecurityStore,
}).start();
const publicDemoRequestGate = new PublicDemoRequestGate({
  configuration: publicDemoProtectionConfiguration,
  dailyBudgetCounter: publicDemoSecurityStore,
  circuitBreaker: publicDemoSecurityStore,
  securityEventPublisher: publicDemoSecurityEventPublisher,
  verifiedClientMilestoneTracker,
});
const publicDemoTurnstileVerifier = new PublicDemoTurnstileVerifier({
  configuration: readPublicDemoTurnstileConfiguration({
    publicDemoProtectionConfiguration,
  }),
});
const safeStructuredLogger = new TaskFenceSafeStructuredLogger();

function createBrokerHealthResponse(): Response {
  try {
    return Response.json({
      service: "taskfence-broker",
      status: "ok",
      mode: "demoLand",
      truthLabel: modeTruthLabel("demoLand"),
      publicDemoEnabled:
        publicDemoProtectionConfiguration.publicDemoEnabled,
      publicDemoCircuitBreakerOpen: publicDemoSecurityStore.isOpen(),
      persistentSafetyStore: "available",
    });
  } catch {
    return Response.json(
      {
        service: "taskfence-broker",
        status: "degraded",
        publicDemoEnabled: false,
        persistentSafetyStore: "unavailable",
      },
      { status: 503 },
    );
  }
}

/**
 * This Bun server is the first local shape of the TaskFence broker.
 *
 * The web app and MCP server are allowed to ask this boundary for decisions, but
 * Ai model output is never trusted by itself. External requests arrive as plain
 * JSON, then the core package validates and evaluates them before any provider
 * adapter would be allowed to run.
 */
const server = Bun.serve({
  port: configuredPort,
  routes: {
    "/health": {
      GET: createBrokerHealthResponse,
    },
    "/v1/demo/fence": {
      GET: () => {
        const fixedDemoStartTime = new Date("2026-07-18T18:00:00.000Z");

        return Response.json(createShoppingFence(fixedDemoStartTime));
      },
    },
    "/v1/decide": {
      POST: async (request) => {
        let candidatePayload: unknown;

        try {
          candidatePayload = await request.json();
        } catch {
          return Response.json(
            {
              kind: "deny",
              reasonCode: "DENY_INVALID_INPUT",
              humanReason: "The request body must contain valid JSON.",
            },
            { status: 400 },
          );
        }

        if (
          typeof candidatePayload !== "object" ||
          candidatePayload === null ||
          !("fence" in candidatePayload) ||
          !("action" in candidatePayload)
        ) {
          return Response.json(
            {
              kind: "deny",
              reasonCode: "DENY_INVALID_INPUT",
              humanReason: "The request must include fence and action objects.",
            },
            { status: 400 },
          );
        }

        /*
         * This route intentionally passes unknown JSON into the fail-closed
         * evaluator. The broker does not assume the request came from a good
         * agent, a good UI, or even a correctly shaped client.
         */
        const decision = evaluateUntrustedAction(
          candidatePayload.fence,
          candidatePayload.action,
          { now: new Date() },
        );

        return Response.json(decision, {
          status: decision.kind === "deny" ? 403 : 200,
        });
      },
    },
    "/v1/demo/runs/purchase": {
      OPTIONS: (request) =>
        new Response(null, {
          status: 204,
          headers: createCorsHeaders(request, allowedWebOrigins),
        }),
      POST: (request) =>
        safeStructuredLogger.observeHttpRequest({
          routeIdentifier: "public-purchase-demo-run",
          handler: () =>
            handlePurchaseDemoRunRequest({
              request,
              allowedWebOrigins,
              purchaseDemoRunService,
              publicDemoProtectionConfiguration,
              publicDemoRequestGate,
              publicDemoTurnstileVerifier,
              securityEventPublisher: publicDemoSecurityEventPublisher,
            }),
        }),
    },
    "/v1/demo/runs/purchase/:runId/control": {
      OPTIONS: (request) =>
        new Response(null, {
          status: 204,
          headers: createCorsHeaders(request, allowedWebOrigins),
        }),
      POST: (request) =>
        safeStructuredLogger.observeHttpRequest({
          routeIdentifier: "public-purchase-lifecycle-control",
          handler: () =>
            handlePurchaseDemoControlRequest({
              request,
              runId: request.params.runId,
              allowedWebOrigins,
              purchaseDemoRunService,
              publicDemoProtectionConfiguration,
              securityEventPublisher: publicDemoSecurityEventPublisher,
            }),
        }),
    },
  },
  fetch: () => Response.json({ error: "Not found" }, { status: 404 }),
});

safeStructuredLogger.recordBrokerStarted({
  listeningPort: configuredPort,
  publicDemoEnabled: publicDemoProtectionConfiguration.publicDemoEnabled,
});
