import type {
  DemoRunEvent,
  DemoTaskParameterSelections,
  DemoTaskPreset,
  PurchaseDemoRunResponse,
  ReconsiderationRequest,
} from "@taskfence/core";
import { useEffect, useRef } from "react";
import {
  ReconsiderationIntercept,
  type ReconsiderationInteractionState,
} from "./ReconsiderationIntercept";
import { AuthorityCard } from "./AuthorityCard";
import { buildPlainLanguageFencePreview } from "../lib/demo-ui";
import type { TaskFenceAgentVideoStateIdentifier } from "../lib/taskfence-agent-state-presentation";
import { MovableClaraCompanion } from "./MovableClaraCompanion";
import { TaskFenceAgentStage } from "./TaskFenceAgentStage";
import {
  RunTerminalOutcomePanel,
} from "./RunTerminalOutcomePanel";
import type { RunTerminalOutcome } from "../lib/run-terminal-outcome";
import { createSignedReceiptProofModel } from "../lib/signed-receipt-proof-model";
import { SignedReceiptProofCard } from "./SignedReceiptProofCard";

export type DemoRunStatus =
  | "running"
  | "paused"
  | "awaiting-user"
  | "revoked"
  | "complete"
  | "denied"
  | "failed";

interface RunObserverProps {
  taskPreset: DemoTaskPreset;
  parameterSelections: DemoTaskParameterSelections;
  events: DemoRunEvent[];
  currentEventIndex: number;
  runStatus: DemoRunStatus;
  runSource: "real-local-broker" | "scripted-fallback";
  runEvidence: PurchaseDemoRunResponse | null;
  fallbackReason: string | null;
  controlMessage: string | null;
  reconsiderationRequest: ReconsiderationRequest | null;
  reconsiderationInteractionState: ReconsiderationInteractionState;
  onPause: () => void;
  onResume: () => void;
  onRevoke: () => void;
  onReset: () => void;
  onDeclineReconsideration: () => void;
  onReviewReplacementFence: () => void;
  onKeepOriginalFence: () => void;
  agentStageStateIdentifier: TaskFenceAgentVideoStateIdentifier;
  agentStageNextLikelyStateIdentifier: TaskFenceAgentVideoStateIdentifier | null;
  agentStageAuthoritativeEventIdentifier: string;
  onAgentStagePlaybackStarted: (
    startedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ) => void;
  onAgentStagePlaybackEnded: (
    completedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ) => void;
  terminalOutcome: RunTerminalOutcome | null;
}

export function RunObserver({
  taskPreset,
  parameterSelections,
  events,
  currentEventIndex,
  runStatus,
  runSource,
  runEvidence,
  fallbackReason,
  controlMessage,
  reconsiderationRequest,
  reconsiderationInteractionState,
  onPause,
  onResume,
  onRevoke,
  onReset,
  onDeclineReconsideration,
  onReviewReplacementFence,
  onKeepOriginalFence,
  agentStageStateIdentifier,
  agentStageNextLikelyStateIdentifier,
  agentStageAuthoritativeEventIdentifier,
  onAgentStagePlaybackStarted,
  onAgentStagePlaybackEnded,
  terminalOutcome,
}: RunObserverProps) {
  const currentEvent = events[Math.min(currentEventIndex, events.length - 1)];
  const visibleEvents = events.slice(0, currentEventIndex + 1);
  const newestFirstVisibleEvents = [...visibleEvents].reverse();
  const activityStreamContainerReference = useRef<HTMLDivElement | null>(null);
  const isRealLocalBrokerRun = runSource === "real-local-broker";
  const providerEvidence = runEvidence?.signedReceipt?.receipt.providerEvidence;
  const providerTruthLabel =
    providerEvidence === "sandbox"
      ? "REAL SANDBOX API"
      : providerEvidence === "simulated"
        ? "SIMULATED"
        : "NOT AVAILABLE";
  const agentTruthLabel =
    runEvidence?.agentEvidence?.source === "openai-agents-sdk"
      ? "REAL OPENAI AGENT"
      : runEvidence?.agentEvidence?.source === "deterministic-fixture"
        ? "DETERMINISTIC FIXTURE"
        : "NOT CONNECTED";
  const plainLanguageFence = buildPlainLanguageFencePreview(
    taskPreset,
    parameterSelections,
  );
  const signedReceiptProofModel =
    runEvidence?.signedReceipt === undefined
      ? null
      : createSignedReceiptProofModel({
          signedReceipt: runEvidence.signedReceipt,
          receiptWasVerified: runEvidence.receiptVerified === true,
          maximumAuthorityMinorUnits:
            parameterSelections.maximumTotal ??
            runEvidence.signedReceipt.receipt.cumulativeSpentAfterMinorUnits,
          overreachDecision: runEvidence.overreachDecision,
          deniedActionReachedProvider:
            runEvidence.deniedActionReachedProvider,
        });

  useEffect(() => {
    const activityStreamContainer = activityStreamContainerReference.current;
    if (activityStreamContainer === null) {
      return;
    }

    // The newest verified event is inserted at the beginning of the stream.
    // Returning the container to the top prevents an older manual scroll
    // position from hiding the latest information when the run advances.
    activityStreamContainer.scrollTop = 0;
  }, [currentEventIndex, runStatus]);

  return (
    <main className="observer-shell">
      <section className="run-header">
        <div>
          <p className="eyebrow">YOUR LOCAL AGENT, INSIDE THE FENCE</p>
          <h1>{taskPreset.name}</h1>
          <p className="lede">{taskPreset.agentGoal}</p>
          <p className={`run-truth-label ${isRealLocalBrokerRun ? "real" : "fallback"}`}>
            {isRealLocalBrokerRun
              ? runEvidence?.truthLabel
              : "SCRIPTED FALLBACK - SIMULATED EVENTS - NO EXTERNAL EFFECTS"}
          </p>
          {fallbackReason !== null ? (
            <p className="fallback-reason">{fallbackReason}</p>
          ) : null}
          {controlMessage !== null ? (
            <p className="control-evidence-message" aria-live="polite">
              {controlMessage}
            </p>
          ) : null}
        </div>
        <div className={`run-state ${runStatus}`}>
          <span className="status-dot" />
          {runStatus.toUpperCase()}
        </div>
      </section>

      <TaskFenceAgentStage
        authoritativeStateIdentifier={agentStageStateIdentifier}
        authoritativeEventIdentifier={agentStageAuthoritativeEventIdentifier}
        nextLikelyStateIdentifier={agentStageNextLikelyStateIdentifier}
        presentationMode="observer"
        onStatePlaybackStarted={onAgentStagePlaybackStarted}
        onStatePlaybackEnded={onAgentStagePlaybackEnded}
      />

      <MovableClaraCompanion
        agentStageStateIdentifier={agentStageStateIdentifier}
        agentStageAuthoritativeEventIdentifier={
          agentStageAuthoritativeEventIdentifier
        }
      />

      <AuthorityCard
        taskPreset={taskPreset}
        parameterSelections={parameterSelections}
        meterSnapshot={runEvidence?.meterSnapshot ?? null}
        displayMode={isRealLocalBrokerRun ? "authoritative" : "scripted"}
        lifecycleLabel={runStatus}
        plainLanguageFence={plainLanguageFence}
      />

      {reconsiderationRequest !== null ? (
        <ReconsiderationIntercept
          request={reconsiderationRequest}
          interactionState={reconsiderationInteractionState}
          onDecline={onDeclineReconsideration}
          onReviewReplacementFence={onReviewReplacementFence}
          onKeepOriginalFence={onKeepOriginalFence}
        />
      ) : null}

      <section className="observer-grid">
        <article className="observer-panel timeline-panel">
          <div className="panel-heading">
            <div>
              <p className="step-label">
                {isRealLocalBrokerRun ? "BROKER RUN EVENTS" : "SCRIPTED RUN EVENTS"}
              </p>
              <h2>Execution timeline</h2>
            </div>
            <span className="event-counter">
              {Math.min(currentEventIndex + 1, events.length)}/{events.length}
            </span>
          </div>
          <ol className="timeline-list">
            {events.map((event, eventIndex) => {
              const eventState =
                eventIndex < currentEventIndex
                  ? "complete"
                  : eventIndex === currentEventIndex
                    ? "current"
                    : "waiting";
              return (
                <li className={`${eventState} ${event.tone}`} key={event.eventId}>
                  <span className="timeline-marker" aria-hidden="true" />
                  <div>
                    <span className="protocol-label">{event.protocolLabel}</span>
                    <strong>{event.title}</strong>
                  </div>
                </li>
              );
            })}
            {runStatus === "revoked" ? (
              <li className="current deny">
                <span className="timeline-marker" aria-hidden="true" />
                <div>
                <span className="protocol-label">
                  {isRealLocalBrokerRun
                    ? "REAL LEDGER TRANSITION"
                    : "SCRIPTED LIFECYCLE STEP"}
                </span>
                  <strong>Fence permanently revoked</strong>
                </div>
              </li>
            ) : null}
          </ol>
          {terminalOutcome !== null ? (
            <RunTerminalOutcomePanel outcome={terminalOutcome} />
          ) : null}
        </article>

        <div className="observer-secondary-column">
          <article className={`observer-panel explainer-panel ${currentEvent?.tone ?? "neutral"}`}>
            <div className="panel-heading">
              <div>
                <p className="step-label">PLAIN ENGLISH</p>
                <h2>What is happening?</h2>
              </div>
              <span className="layman-chip">NO JARGON</span>
            </div>
            <p className="current-explanation">
              {runStatus === "revoked"
                ? "You permanently revoked this Fence. Your local agent cannot start another action with this authority. A new task requires a new Fence."
                : currentEvent?.plainLanguageExplanation}
            </p>
            <div className="explainer-trust-row">
              <span>Policy and ledger engine</span>
              <strong>{isRealLocalBrokerRun ? "REAL LOCAL RUN" : "SCRIPTED"}</strong>
              <span>Denied action provider call</span>
              <strong>
                {isRealLocalBrokerRun && runEvidence?.deniedActionReachedProvider === false
                  ? "NOT CALLED, PROVED"
                  : "SCRIPTED CLAIM"}
              </strong>
              <span>External provider</span><strong>{providerTruthLabel}</strong>
              <span>Signed receipt</span>
              <strong>
                {isRealLocalBrokerRun && runEvidence?.receiptVerified
                  ? "ED25519 VERIFIED"
                  : "NOT AVAILABLE"}
              </strong>
              <span>OpenAI agent</span><strong>{agentTruthLabel}</strong>
            </div>
          </article>

          <article className="observer-panel activity-panel">
            <div className="panel-heading">
              <div>
                <p className="step-label">READ-ONLY ACTIVITY</p>
                <h2>Local agent activity</h2>
              </div>
              <span className="one-way-chip">ONE-SIDED</span>
            </div>
            <div
              className="activity-stream"
              aria-live="polite"
              ref={activityStreamContainerReference}
            >
              {runStatus === "revoked" ? (
                <div className="activity-entry deny">
                  <span>TASKFENCE</span>
                  <p>Fence revoked. No new provider action can start.</p>
                </div>
              ) : null}
              {newestFirstVisibleEvents.map((event) => (
                <div
                  className={`activity-entry ${event.tone}`}
                  key={event.eventId}
                >
                  <span>
                    {event.tone === "deny" ? "TASKFENCE" : "LOCAL AGENT"}
                  </span>
                  <p>{event.agentActivity}</p>
                </div>
              ))}
            </div>
            <p className="no-chat-note">
              You control the agent through the Fence and the GUI. Optional
              browser narration can speak verified run events aloud.
            </p>
          </article>
        </div>
      </section>

      {signedReceiptProofModel !== null ? (
        <SignedReceiptProofCard
          proofModel={signedReceiptProofModel}
          receiptWasVerified={runEvidence?.receiptVerified === true}
        />
      ) : null}

      <section className="run-controls" aria-label="TaskFence run controls">
        <div>
          <span className="control-title">User controls</span>
          <span className="control-subtitle">Pause safely or revoke permanently.</span>
        </div>
        <div className="control-buttons">
          {runStatus === "paused" ? (
            <button className="control-button resume" type="button" onClick={onResume}>
              Resume
            </button>
          ) : (
            <button
              className="control-button pause"
              type="button"
              onClick={onPause}
              disabled={runStatus !== "running"}
            >
              Pause
            </button>
          )}
          <button
            className="control-button approve"
            type="button"
            disabled={runStatus !== "awaiting-user"}
            title="Use the bounded reconsideration panel to review any requested change"
            onClick={onReviewReplacementFence}
          >
            Approve
          </button>
          <button
            className="control-button revoke"
            type="button"
            onClick={onRevoke}
            disabled={
              runStatus === "revoked" ||
              runStatus === "failed"
            }
          >
            Revoke Fence
          </button>
          <button className="control-button reset" type="button" onClick={onReset}>
            New task
          </button>
        </div>
      </section>
    </main>
  );
}
