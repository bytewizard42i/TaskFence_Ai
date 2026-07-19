import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  createShoppingFence,
  evaluateUntrustedAction,
  modeTruthLabel,
} from "@taskfence/core";
import { z } from "zod";

const taskFenceMcpServer = new McpServer({
  name: "taskfence-broker",
  version: "0.0.1",
});

taskFenceMcpServer.registerTool(
  "taskfence_preview_shopping_fence",
  {
    title: "Preview a safe shopping fence",
    description:
      "Returns a deterministic DemoLand fence. This tool previews authority and creates no external effect.",
    inputSchema: {},
  },
  async () => {
    const deterministicNow = new Date("2026-07-18T18:00:00.000Z");
    const fence = createShoppingFence(deterministicNow);
    const output = {
      truthLabel: modeTruthLabel("demoLand"),
      fence,
    };

    return {
      content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
      structuredContent: output,
    };
  },
);

taskFenceMcpServer.registerTool(
  "taskfence_decide",
  {
    title: "Evaluate an action against a TaskFence",
    description:
      "Runs the deterministic, fail-closed policy evaluator. It does not execute the requested action.",
    inputSchema: {
      fence: z.unknown().describe("A TaskFence v1 Fence object."),
      action: z.unknown().describe("A TaskFence v1 Action Envelope object."),
    },
  },
  async ({ fence, action }) => {
    const decision = evaluateUntrustedAction(fence, action, { now: new Date() });

    return {
      content: [{ type: "text", text: JSON.stringify(decision, null, 2) }],
      structuredContent: { decision },
      isError: decision.kind === "deny",
    };
  },
);

const transport = new StdioServerTransport();
await taskFenceMcpServer.connect(transport);
