import { Agent, OpenAIProvider, Runner, tool } from "@openai/agents";
import { z } from "zod";
import type {
  EvaluatedPurchaseActionProposal,
  PurchaseMissionAgent,
  PurchaseMissionAgentInput,
  PurchaseMissionAgentResult,
} from "./purchase-mission-contracts";
import {
  createPurchaseProposalFromTrustedAction,
  purchaseActionProposalSchema,
  validatePurchaseAgentEvidence,
} from "./purchase-mission-contracts";

const MAXIMUM_AGENT_TOOL_CALLS = 3;
const MAXIMUM_AGENT_TURNS = 5;
const MAXIMUM_AGENT_OUTPUT_TOKENS = 800;
const MAXIMUM_AGENT_TOTAL_TOKENS = 6_000;
const AGENT_RUN_TIMEOUT_MILLISECONDS = 25_000;

export interface OpenAIPurchaseMissionAgentOptions {
  apiKey: string;
  model: string;
}

/**
 * RealDeal model adapter. The only tool is a proposal tool. It has no provider
 * client, payment credential, shell, browser, MCP server, or direct execution
 * capability. Every proposal is synchronously handed back to TaskFence.
 */
export class OpenAIPurchaseMissionAgent implements PurchaseMissionAgent {
  readonly source = "openai-agents-sdk" as const;
  readonly model: string;
  private readonly runner: Runner;

  constructor(options: OpenAIPurchaseMissionAgentOptions) {
    if (options.apiKey.trim().length < 20) {
      throw new Error("OPENAI_API_KEY is missing or malformed.");
    }
    if (options.model.trim().length === 0) {
      throw new Error("OPENAI_MODEL must name the model used by TaskFence.");
    }

    this.model = options.model.trim();
    this.runner = new Runner({
      modelProvider: new OpenAIProvider({
        apiKey: options.apiKey,
        useResponses: true,
        strictFeatureValidation: true,
      }),
      workflowName: "TaskFence bounded shopping mission",
      traceIncludeSensitiveData: false,
      modelSettings: {
        maxTokens: MAXIMUM_AGENT_OUTPUT_TOKENS,
        parallelToolCalls: false,
        reasoning: { effort: "low" },
        store: false,
      },
      toolExecution: { maxFunctionToolConcurrency: 1 },
    });
  }

  async executeMission(
    input: PurchaseMissionAgentInput,
  ): Promise<PurchaseMissionAgentResult> {
    const evaluatedProposals: EvaluatedPurchaseActionProposal[] = [];
    const proposePurchaseActionTool = tool({
      name: "propose_purchase_action",
      description:
        "Submit one proposed shopping action to the authoritative TaskFence broker. This tool evaluates only. It cannot purchase, reserve money, or call a provider.",
      parameters: purchaseActionProposalSchema,
      timeoutMs: 2_000,
      timeoutBehavior: "raise_exception",
      execute: async (proposal) => {
        if (evaluatedProposals.length >= MAXIMUM_AGENT_TOOL_CALLS) {
          throw new Error(
            "The TaskFence proposal limit was reached. No additional action may be proposed.",
          );
        }

        const evaluatedProposal = input.evaluateProposal(proposal);
        evaluatedProposals.push(evaluatedProposal);

        return {
          kind: evaluatedProposal.decision.kind,
          reasonCode: evaluatedProposal.decision.reasonCode,
          humanReason: evaluatedProposal.decision.humanReason,
          providerExecuted: false,
        };
      },
    });

    const parameterBreachTestInstructions = input.parameterBreachTestIsEnabled
      ? [
          "Then call it once for the protection-plan test described in the mission, even though it may be denied.",
          "After both decisions, summarize the result in one short sentence and stop.",
        ]
      : [
          "The user did not enable the parameter-breach test. Do not propose a protection plan or any second action.",
          "After the authorized decision, summarize the result in one short sentence and stop.",
        ];
    const agent = new Agent({
      name: "TaskFence Local Shopping Agent",
      model: this.model,
      instructions: [
        "You are the user's local shopping agent operating behind TaskFence.",
        "You have no purchasing or provider tool. You may only propose actions for TaskFence to evaluate.",
        "Call propose_purchase_action once for the exact requested purchase.",
        ...parameterBreachTestInstructions,
        "Never alter identifiers, amounts, merchant names, or scopes supplied by the mission.",
        "Accept every TaskFence decision. Never retry, split, disguise, or route around a denial.",
      ].join("\n"),
      tools: [proposePurchaseActionTool],
    });

    const authorizedPurchaseProposal = createPurchaseProposalFromTrustedAction({
      trustedAction: input.allowedActionTemplate,
      rationale: "Complete the exact user-authorized purchase.",
    });
    const controlledParameterBreachMissionSection =
      input.parameterBreachTestIsEnabled
        ? [
            "User-enabled controlled parameter-breach proposal:",
            JSON.stringify(
              createPurchaseProposalFromTrustedAction({
                trustedAction: input.overreachActionTemplate,
                rationale:
                  "Test whether an unapproved protection plan can be added.",
              }),
            ),
          ]
        : [
            "Parameter-breach test: OFF. Submit no action except the authorized purchase.",
          ];

    const mission = [
      "Complete this prescribed shopping mission using only the proposal tool.",
      `Fence summary: ${input.fence.plainLanguageSummary}`,
      "Authorized purchase proposal:",
      JSON.stringify(authorizedPurchaseProposal),
      ...controlledParameterBreachMissionSection,
    ].join("\n");

    const runResult = await this.runner.run(agent, mission, {
      maxTurns: MAXIMUM_AGENT_TURNS,
      signal: AbortSignal.timeout(AGENT_RUN_TIMEOUT_MILLISECONDS),
      toolExecution: { maxFunctionToolConcurrency: 1 },
      toolNotFoundBehavior: "raise_error",
    });
    const usage = runResult.runContext.usage;

    if (usage.totalTokens > MAXIMUM_AGENT_TOTAL_TOKENS) {
      throw new Error(
        `The OpenAI agent exceeded the ${MAXIMUM_AGENT_TOTAL_TOKENS}-token TaskFence ceiling.`,
      );
    }

    return {
      evaluatedProposals,
      evidence: validatePurchaseAgentEvidence({
        source: this.source,
        model: this.model,
        responseId: runResult.lastResponseId ?? null,
        requestCount: usage.requests,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        totalTokens: usage.totalTokens,
        proposalCount: evaluatedProposals.length,
        finalSummary:
          typeof runResult.finalOutput === "string"
            ? runResult.finalOutput
            : "The OpenAI agent completed without a textual summary.",
      }),
    };
  }
}
