import {
  createShoppingFence,
  evaluateUntrustedAction,
  modeTruthLabel,
} from "@taskfence/core";
import { PurchaseDemoRunService } from "./demo/purchase-run-service";
import { createCorsHeaders, readAllowedWebOrigin } from "./http/cors";
import { handlePurchaseDemoRunRequest } from "./http/purchase-demo-route";
import { handlePurchaseDemoControlRequest } from "./http/purchase-demo-control-route";

const configuredPort = Number.parseInt(
  process.env.TASKFENCE_BROKER_PORT ?? "3100",
  10,
);

if (!Number.isInteger(configuredPort) || configuredPort < 1 || configuredPort > 65_535) {
  throw new Error("TASKFENCE_BROKER_PORT must be an integer from 1 through 65535.");
}

const allowedWebOrigin = readAllowedWebOrigin();
const purchaseDemoRunService = new PurchaseDemoRunService();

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
      GET: () =>
        Response.json({
          service: "taskfence-broker",
          status: "ok",
          mode: "demoLand",
          truthLabel: modeTruthLabel("demoLand"),
        }),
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
          headers: createCorsHeaders(request, allowedWebOrigin),
        }),
      POST: (request) =>
        handlePurchaseDemoRunRequest({
          request,
          allowedWebOrigin,
          purchaseDemoRunService,
        }),
    },
    "/v1/demo/runs/purchase/:runId/control": {
      OPTIONS: (request) =>
        new Response(null, {
          status: 204,
          headers: createCorsHeaders(request, allowedWebOrigin),
        }),
      POST: (request) =>
        handlePurchaseDemoControlRequest({
          request,
          runId: request.params.runId,
          allowedWebOrigin,
          purchaseDemoRunService,
        }),
    },
  },
  fetch: () => Response.json({ error: "Not found" }, { status: 404 }),
});

console.info(`TaskFence broker listening on ${server.url}`);
