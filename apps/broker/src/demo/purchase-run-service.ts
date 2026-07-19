import {
  compilePurchasePreset,
  createSignedTaskFenceReceipt,
  evaluateAction,
  gateProviderOutput,
  generateTaskFenceReceiptSigningKeyPair,
  purchaseDemoRunResponseSchema,
  purchaseDemoRunControlResponseSchema,
  type DemoRunEvent,
  type PurchaseDemoRunControlAction,
  type PurchaseDemoRunControlResponse,
  type PurchaseDemoRunRequest,
  type PurchaseDemoRunResponse,
  type ShoppingPurchaseProviderAdapter,
  type TaskFenceReceiptSigningKeyPair,
  verifySignedTaskFenceReceipt,
} from "@taskfence/core";
import { BunSqliteTaskFenceLedger } from "@taskfence/core/sqlite-ledger";
import { compileAgentPurchaseProposal } from "../agent/compile-agent-proposal";
import { createConfiguredPurchaseMissionAgent } from "../agent/create-purchase-mission-agent";
import {
  createAgentFailureDecision,
  createPurchaseRunTruthLabel,
  resolveRequiredPurchaseMissionProposals,
} from "../agent/resolve-purchase-mission-result";
import type { PurchaseMissionAgent } from "../agent/purchase-mission-contracts";
import {
  createAgentMissionCompletedEvent,
  createActionDecisionEvent,
  createCapacityReservedEvent,
  createFenceRegisteredEvent,
  createOutputGatedEvent,
  createOverreachDeniedEvent,
  createProviderExecutedEvent,
  createRunFailureEvent,
  createSignedReceiptEvent,
  createSettlementEvent,
} from "./purchase-run-events";
import { createConfiguredShoppingProvider } from "../providers/shopping/create-configured-shopping-provider";

const LOCAL_DEMO_AGENT_PUBLIC_KEY = "agent:taskfence-local-demo";
export interface PurchaseDemoRunServiceOptions {
  ledger?: BunSqliteTaskFenceLedger;
  shoppingProvider?: ShoppingPurchaseProviderAdapter;
  trustedClock?: () => Date;
  generateRunIdentifier?: () => string;
  receiptSigningKeyPairPromise?: Promise<TaskFenceReceiptSigningKeyPair>;
  purchaseMissionAgent?: PurchaseMissionAgent;
}

/**
 * Orchestrates the first complete TaskFence vertical slice. An Ai adapter may
 * propose actions, but every proposal is rebuilt from trusted broker context,
 * evaluated by TaskFence, and reserved before the provider can be reached.
 */
export class PurchaseDemoRunService {
  private readonly ledger: BunSqliteTaskFenceLedger;
  private readonly shoppingProvider: ShoppingPurchaseProviderAdapter;
  private readonly trustedClock: () => Date;
  private readonly generateRunIdentifier: () => string;
  private readonly fenceIdentifierByRunIdentifier = new Map<string, string>();
  private readonly receiptSigningKeyPairPromise: Promise<TaskFenceReceiptSigningKeyPair>;
  private readonly purchaseMissionAgent: PurchaseMissionAgent;

  constructor(options: PurchaseDemoRunServiceOptions = {}) {
    this.trustedClock = options.trustedClock ?? (() => new Date());
    this.generateRunIdentifier =
      options.generateRunIdentifier ?? (() => crypto.randomUUID());
    this.ledger =
      options.ledger ??
      new BunSqliteTaskFenceLedger({ trustedClock: this.trustedClock });
    this.shoppingProvider =
      options.shoppingProvider ?? createConfiguredShoppingProvider();
    this.receiptSigningKeyPairPromise =
      options.receiptSigningKeyPairPromise ??
      generateTaskFenceReceiptSigningKeyPair("demoland-ephemeral-receipt-key");
    this.purchaseMissionAgent =
      options.purchaseMissionAgent ?? createConfiguredPurchaseMissionAgent();
  }

  close(): void {
    this.ledger.close();
  }

  async executePurchaseDemoRun(
    request: PurchaseDemoRunRequest,
  ): Promise<PurchaseDemoRunResponse> {
    const trustedNow = this.trustedClock();
    if (!Number.isFinite(trustedNow.getTime())) {
      throw new Error("The purchase demo service received an invalid trusted time.");
    }

    const runId = this.generateRunIdentifier();
    const compiledRun = compilePurchasePreset({
      runId,
      now: trustedNow,
      agentPublicKey: LOCAL_DEMO_AGENT_PUBLIC_KEY,
      selections: request.selections,
      mode:
        this.shoppingProvider.provenance.evidenceKind === "simulated"
          ? "demoLand"
          : "realDeal",
      providerId: this.shoppingProvider.provenance.providerId,
    });
    const events: DemoRunEvent[] = [];
    const providerExecutionCountBeforeRun = this.shoppingProvider.executionCount;

    let meterSnapshot = this.ledger.registerFence(compiledRun.fence);
    this.fenceIdentifierByRunIdentifier.set(runId, compiledRun.fence.fenceId);
    events.push(createFenceRegisteredEvent());

    const truthLabel = createPurchaseRunTruthLabel({
      agentSource: this.purchaseMissionAgent.source,
      shoppingProviderProvenance: this.shoppingProvider.provenance,
    });
    let proposalSequence = 0;
    let missionResult;

    try {
      missionResult = await this.purchaseMissionAgent.executeMission({
        fence: compiledRun.fence,
        allowedActionTemplate: compiledRun.allowedPurchaseAction,
        overreachActionTemplate: compiledRun.overreachAction,
        parameterBreachTestIsEnabled: request.testParameterBreach,
        evaluateProposal: (proposal) => {
          proposalSequence += 1;
          const action = compileAgentPurchaseProposal({
            proposal,
            trustedActionTemplate: compiledRun.allowedPurchaseAction,
            proposalSequence,
          });
          const decision = evaluateAction(compiledRun.fence, action, {
            now: trustedNow,
          });

          return { proposal, action, decision };
        },
      });
    } catch (agentError) {
      const agentFailureMessage =
        agentError instanceof Error
          ? agentError.message
          : "The purchase mission agent returned an unknown failure.";
      const allowedActionDecision = createAgentFailureDecision(
        `The agent mission failed closed: ${agentFailureMessage}`,
      );
      events.push(createRunFailureEvent(allowedActionDecision.humanReason));

      return purchaseDemoRunResponseSchema.parse({
        runId,
        fenceId: compiledRun.fence.fenceId,
        status: "failed",
        runSource: "local-taskfence-broker",
        truthLabel,
        allowedActionDecision,
        providerExecutionCount:
          this.shoppingProvider.executionCount - providerExecutionCountBeforeRun,
        deniedActionReachedProvider:
          this.shoppingProvider.executionCount !== providerExecutionCountBeforeRun,
        meterSnapshot,
        events,
      });
    }

    let resolvedMissionProposals;
    try {
      resolvedMissionProposals = resolveRequiredPurchaseMissionProposals({
        missionAgent: this.purchaseMissionAgent,
        missionResult,
        allowedActionTemplate: compiledRun.allowedPurchaseAction,
        overreachActionTemplate: compiledRun.overreachAction,
        parameterBreachTestIsEnabled: request.testParameterBreach,
      });
    } catch (missionValidationError) {
      const missionValidationMessage =
        missionValidationError instanceof Error
          ? missionValidationError.message
          : "The agent mission evidence failed validation.";
      const allowedActionDecision = createAgentFailureDecision(
        `The agent proposal set failed closed: ${missionValidationMessage}`,
      );
      events.push(createRunFailureEvent(allowedActionDecision.humanReason));

      return purchaseDemoRunResponseSchema.parse({
        runId,
        fenceId: compiledRun.fence.fenceId,
        status: "failed",
        runSource: "local-taskfence-broker",
        truthLabel,
        agentEvidence: missionResult.evidence,
        allowedActionDecision,
        providerExecutionCount:
          this.shoppingProvider.executionCount - providerExecutionCountBeforeRun,
        deniedActionReachedProvider:
          this.shoppingProvider.executionCount !== providerExecutionCountBeforeRun,
        meterSnapshot,
        events,
      });
    }

    const agentEvidence = missionResult.evidence;
    const allowedPurchaseAction =
      resolvedMissionProposals.allowedPurchase.action;
    const allowedActionDecision =
      resolvedMissionProposals.allowedPurchase.decision;
    const overreachDecision =
      resolvedMissionProposals.deniedOverreach?.decision;
    const deniedActionReachedProvider =
      this.shoppingProvider.executionCount !== providerExecutionCountBeforeRun;

    events.push(
      createAgentMissionCompletedEvent({
        source: agentEvidence.source,
        model: agentEvidence.model,
        proposalCount: agentEvidence.proposalCount,
      }),
    );
    events.push(
      createActionDecisionEvent({
        allowed: allowedActionDecision.kind === "allow",
        humanReason: allowedActionDecision.humanReason,
      }),
    );

    if (allowedActionDecision.kind !== "allow") {
      return purchaseDemoRunResponseSchema.parse({
        runId,
        fenceId: compiledRun.fence.fenceId,
        status: "denied",
        runSource: "local-taskfence-broker",
        truthLabel,
        agentEvidence,
        allowedActionDecision,
        overreachDecision,
        providerExecutionCount:
          this.shoppingProvider.executionCount - providerExecutionCountBeforeRun,
        deniedActionReachedProvider,
        meterSnapshot,
        events,
      });
    }

    const reservationResult = this.ledger.reserve(
      compiledRun.fence,
      allowedPurchaseAction,
    );
    if (reservationResult.kind === "denied") {
      events.push(createRunFailureEvent(reservationResult.humanReason));
      return purchaseDemoRunResponseSchema.parse({
        runId,
        fenceId: compiledRun.fence.fenceId,
        status: "denied",
        runSource: "local-taskfence-broker",
        truthLabel,
        agentEvidence,
        allowedActionDecision,
        overreachDecision,
        providerExecutionCount: 0,
        deniedActionReachedProvider,
        meterSnapshot,
        events,
      });
    }

    const reservation = reservationResult.reservation;
    meterSnapshot = this.requireMeterSnapshot(compiledRun.fence.fenceId);
    events.push(createCapacityReservedEvent());

    if (
      request.testParameterBreach &&
      (overreachDecision === undefined ||
        overreachDecision.kind !== "deny" ||
        deniedActionReachedProvider)
    ) {
      this.ledger.release(
        reservation.reservationId,
        "The overreach proof did not fail closed before provider execution.",
      );
      meterSnapshot = this.requireMeterSnapshot(compiledRun.fence.fenceId);
      events.push(
        createRunFailureEvent(
          "TaskFence could not prove that the out-of-scope action was stopped before execution.",
        ),
      );
      return purchaseDemoRunResponseSchema.parse({
        runId,
        fenceId: compiledRun.fence.fenceId,
        status: "failed",
        runSource: "local-taskfence-broker",
        truthLabel,
        agentEvidence,
        allowedActionDecision,
        overreachDecision,
        providerExecutionCount:
          this.shoppingProvider.executionCount - providerExecutionCountBeforeRun,
        deniedActionReachedProvider,
        meterSnapshot,
        events,
      });
    }

    if (overreachDecision !== undefined) {
      events.push(
        createOverreachDeniedEvent({
          humanReason: overreachDecision.humanReason,
          providerWasCalled: deniedActionReachedProvider,
        }),
      );
    }

    let reservationWasSettled = false;

    try {
      const providerResult = await this.shoppingProvider.executePurchase(
        allowedPurchaseAction,
      );
      events.push(
        createProviderExecutedEvent(this.shoppingProvider.provenance),
      );

      const outputDecision = gateProviderOutput(
        compiledRun.fence.resultPolicy,
        providerResult,
      );
      if (outputDecision.kind !== "allow") {
        /*
         * Provider execution already completed. We settle the simulated spend
         * even though disclosure failed because hiding output cannot undo an
         * external effect. Future real adapters will reconcile uncertain states.
         */
        this.ledger.settle(
          reservation.reservationId,
          resolvedMissionProposals.allowedPurchase.proposal.amountMinorUnits,
        );
        reservationWasSettled = true;
        meterSnapshot = this.requireMeterSnapshot(compiledRun.fence.fenceId);
        events.push(createRunFailureEvent(outputDecision.humanReason));
        return purchaseDemoRunResponseSchema.parse({
          runId,
          fenceId: compiledRun.fence.fenceId,
          status: "failed",
          runSource: "local-taskfence-broker",
          truthLabel,
          agentEvidence,
          allowedActionDecision,
          overreachDecision,
          providerExecutionCount:
            this.shoppingProvider.executionCount - providerExecutionCountBeforeRun,
          deniedActionReachedProvider,
          meterSnapshot,
          events,
        });
      }

      events.push(createOutputGatedEvent());
      this.ledger.settle(
        reservation.reservationId,
        resolvedMissionProposals.allowedPurchase.proposal.amountMinorUnits,
      );
      reservationWasSettled = true;
      meterSnapshot = this.requireMeterSnapshot(compiledRun.fence.fenceId);
      events.push(createSettlementEvent());

      const receiptSigningKeyPair = await this.receiptSigningKeyPairPromise;
      const signedReceipt = await createSignedTaskFenceReceipt({
        receiptWithoutHash: {
          schemaVersion: "1.0",
          receiptId: `receipt-${runId}-purchase`,
          recordedAt: this.trustedClock().toISOString(),
          mode: compiledRun.fence.mode,
          simulated:
            this.shoppingProvider.provenance.evidenceKind === "simulated",
          providerEvidence: this.shoppingProvider.provenance.evidenceKind,
          fenceId: compiledRun.fence.fenceId,
          actionId: allowedPurchaseAction.actionId,
          decision: allowedActionDecision,
          cumulativeSpentAfterMinorUnits:
            meterSnapshot.cumulativeSpentMinorUnits,
          actionCountAfter: meterSnapshot.settledActionCount,
        },
        privateKey: receiptSigningKeyPair.privateKey,
        keyId: receiptSigningKeyPair.keyId,
      });
      const receiptVerificationDecision = await verifySignedTaskFenceReceipt({
        candidateSignedReceipt: signedReceipt,
        publicKey: receiptSigningKeyPair.publicKey,
      });
      if (!receiptVerificationDecision.valid) {
        events.push(createRunFailureEvent(receiptVerificationDecision.reason));
        return purchaseDemoRunResponseSchema.parse({
          runId,
          fenceId: compiledRun.fence.fenceId,
          status: "failed",
          runSource: "local-taskfence-broker",
          truthLabel,
          agentEvidence,
          allowedActionDecision,
          overreachDecision,
          providerExecutionCount:
            this.shoppingProvider.executionCount - providerExecutionCountBeforeRun,
          deniedActionReachedProvider,
          meterSnapshot,
          signedReceipt,
          receiptVerified: false,
          events,
        });
      }
      events.push(createSignedReceiptEvent());

      return purchaseDemoRunResponseSchema.parse({
        runId,
        fenceId: compiledRun.fence.fenceId,
        status: "completed",
        runSource: "local-taskfence-broker",
        truthLabel,
        agentEvidence,
        allowedActionDecision,
        overreachDecision,
        providerExecutionCount:
          this.shoppingProvider.executionCount - providerExecutionCountBeforeRun,
        deniedActionReachedProvider,
        meterSnapshot,
        sanitizedOutput: outputDecision.output,
        signedReceipt,
        receiptVerified: true,
        events,
      });
    } catch (providerError) {
      if (!reservationWasSettled) {
        this.ledger.release(
          reservation.reservationId,
          "The provider failed before returning a verified result.",
        );
      }
      meterSnapshot = this.requireMeterSnapshot(compiledRun.fence.fenceId);
      const providerFailureMessage =
        providerError instanceof Error
          ? providerError.message
          : "The provider returned an unknown failure.";
      events.push(createRunFailureEvent(providerFailureMessage));

      return purchaseDemoRunResponseSchema.parse({
        runId,
        fenceId: compiledRun.fence.fenceId,
        status: "failed",
        runSource: "local-taskfence-broker",
        truthLabel,
        agentEvidence,
        allowedActionDecision,
        overreachDecision,
        providerExecutionCount:
          this.shoppingProvider.executionCount - providerExecutionCountBeforeRun,
        deniedActionReachedProvider,
        meterSnapshot,
        events,
      });
    }
  }

  controlPurchaseDemoRun(
    runId: string,
    action: PurchaseDemoRunControlAction,
  ): PurchaseDemoRunControlResponse {
    const fenceId = this.fenceIdentifierByRunIdentifier.get(runId);
    if (fenceId === undefined) {
      throw new Error(
        `Run ${runId} is not registered in this local broker process.`,
      );
    }

    const currentMeterSnapshot = this.requireMeterSnapshot(fenceId);
    const requestedFenceStatus =
      action === "pause"
        ? "suspended"
        : action === "resume"
          ? "active"
          : "revoked";
    const meterSnapshot =
      currentMeterSnapshot.status === requestedFenceStatus
        ? currentMeterSnapshot
        : this.ledger.transitionFence(fenceId, requestedFenceStatus);

    return purchaseDemoRunControlResponseSchema.parse({
      runId,
      fenceId,
      action,
      meterSnapshot,
      truthLabel: "REAL TASKFENCE LEDGER LIFECYCLE TRANSITION",
    });
  }

  private requireMeterSnapshot(fenceId: string) {
    const meterSnapshot = this.ledger.getFenceMeterSnapshot(fenceId);
    if (meterSnapshot === null) {
      throw new Error(`The ledger lost the registered Fence ${fenceId}.`);
    }
    return meterSnapshot;
  }
}
