"use client";

import {
  DEMO_TASK_PRESETS,
  createDefaultTaskParameterSelections,
  type DemoTaskParameterSelections,
  type DemoRunEvent,
  type DemoTaskPreset,
  type PurchaseDemoRunResponse,
  type ReconsiderationRequest,
} from "@taskfence/core";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { useBritishVoiceGuide } from "../hooks/useBritishVoiceGuide";
import { useBoundaryAlertSound } from "../hooks/useBoundaryAlertSound";
import { createSimulatedRunEvents } from "../lib/demo-ui";
import { createProtectionPlanReconsiderationRequest } from "../lib/reconsideration-demo";
import {
  getNextLikelyTaskFenceAgentStateIdentifier,
  getTaskFenceAgentStatePresentation,
  resolveTaskFenceAgentStateIdentifierForRunEvent,
  type TaskFenceAgentVideoStateIdentifier,
} from "../lib/taskfence-agent-state-presentation";
import { runPurchaseThroughLocalBroker } from "../lib/taskfence-broker-client";
import { controlPurchaseThroughLocalBroker } from "../lib/taskfence-broker-client";
import { buildRunTerminalOutcome } from "../lib/run-terminal-outcome";
import { RunObserver, type DemoRunStatus } from "./RunObserver";
import type { ReconsiderationInteractionState } from "./ReconsiderationIntercept";
import { TaskConfigurator } from "./TaskConfigurator";
import { VoiceGuideControl } from "./VoiceGuideControl";

const taskPresets: DemoTaskPreset[] = DEMO_TASK_PRESETS;
const runEventPresentationDurationMilliseconds = 6_250;
const configuredTurnstileSiteKey =
  process.env.NEXT_PUBLIC_TASKFENCE_TURNSTILE_SITE_KEY?.trim() || null;

type ReconsiderationAgentStageStateIdentifier =
  | "overambitious-action-proposed"
  | "overambitious-action-contained"
  | "awaiting-reconsideration-decision";

export function TaskFenceDemo() {
  const voiceGuide = useBritishVoiceGuide();
  const boundaryAlertSound = useBoundaryAlertSound();
  const voiceGuideWasEnabledReference = useRef(false);
  const narratedTerminalOutcomeReference = useRef<string | null>(null);
  const [selectedTaskPreset, setSelectedTaskPreset] = useState(taskPresets[0]!);
  const [parameterSelections, setParameterSelections] =
    useState<DemoTaskParameterSelections>(() =>
      createDefaultTaskParameterSelections(taskPresets[0]!),
    );
  const [parameterBreachTestIsEnabled, setParameterBreachTestIsEnabled] =
    useState(false);
  const [activeScreen, setActiveScreen] = useState<"configure" | "observe">(
    "configure",
  );
  const [currentEventIndex, setCurrentEventIndex] = useState(0);
  const [runStatus, setRunStatus] = useState<DemoRunStatus>("running");
  const [terminalRunStatus, setTerminalRunStatus] =
    useState<DemoRunStatus>("complete");
  const [runEvents, setRunEvents] = useState<DemoRunEvent[]>([]);
  const [runEvidence, setRunEvidence] =
    useState<PurchaseDemoRunResponse | null>(null);
  const [runSource, setRunSource] = useState<
    "real-local-broker" | "scripted-fallback"
  >("scripted-fallback");
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetSequence, setTurnstileResetSequence] = useState(0);
  const [controlMessage, setControlMessage] = useState<string | null>(null);
  const [reconsiderationRequest, setReconsiderationRequest] =
    useState<ReconsiderationRequest | null>(null);
  const [reconsiderationInteractionState, setReconsiderationInteractionState] =
    useState<ReconsiderationInteractionState>("awaiting-user");
  const [
    configurationAgentStageStateIdentifier,
    setConfigurationAgentStageStateIdentifier,
  ] = useState<TaskFenceAgentVideoStateIdentifier>("welcome");
  const [
    reconsiderationAgentStageStateIdentifier,
    setReconsiderationAgentStageStateIdentifier,
  ] = useState<ReconsiderationAgentStageStateIdentifier>(
    "overambitious-action-proposed",
  );
  const [
    lifecycleAgentStageStateOverride,
    setLifecycleAgentStageStateOverride,
  ] = useState<TaskFenceAgentVideoStateIdentifier | null>(null);
  const overAmbitiousActionInterceptIsActive =
    parameterBreachTestIsEnabled &&
    runStatus === "awaiting-user" &&
    reconsiderationInteractionState !== "declined";

  const simulatedRunEvents = useMemo(
    () =>
      createSimulatedRunEvents(
        selectedTaskPreset,
        parameterBreachTestIsEnabled,
      ),
    [parameterBreachTestIsEnabled, selectedTaskPreset],
  );
  const currentRunEvent =
    runEvents[Math.min(currentEventIndex, runEvents.length - 1)];
  const currentAgentStageStateIdentifier = useMemo(() => {
    if (activeScreen === "configure") {
      return configurationAgentStageStateIdentifier;
    }

    if (lifecycleAgentStageStateOverride !== null) {
      return lifecycleAgentStageStateOverride;
    }

    if (runStatus === "revoked") {
      return "fence-revoked";
    }

    if (runStatus === "paused") {
      return "fence-paused";
    }

    const currentEventIsReconsiderationDenial =
      currentRunEvent?.eventId === "protection-plan-denied" ||
      currentRunEvent?.eventId === "overreach-denied";

    if (
      currentEventIsReconsiderationDenial &&
      reconsiderationRequest === null &&
      parameterBreachTestIsEnabled &&
      selectedTaskPreset.presetId === "buy-an-item" &&
      parameterSelections.accessories === "ask"
    ) {
      return runEvents[currentEventIndex - 1]?.eventId === "overreach-proposed"
        ? "overambitious-action-contained"
        : "overambitious-action-proposed";
    }

    if (
      reconsiderationRequest !== null &&
      currentEventIsReconsiderationDenial
    ) {
      if (reconsiderationInteractionState === "declined") {
        return "original-fence-preserved";
      }

      if (reconsiderationInteractionState === "reviewing-replacement") {
        return "replacement-fence-issued";
      }

      if (runStatus === "awaiting-user") {
        return reconsiderationAgentStageStateIdentifier;
      }
    }

    return resolveTaskFenceAgentStateIdentifierForRunEvent(
      currentRunEvent?.eventId,
    );
  }, [
    activeScreen,
    configurationAgentStageStateIdentifier,
    currentEventIndex,
    currentRunEvent?.eventId,
    lifecycleAgentStageStateOverride,
    parameterSelections.accessories,
    parameterBreachTestIsEnabled,
    reconsiderationAgentStageStateIdentifier,
    reconsiderationInteractionState,
    reconsiderationRequest,
    runEvents,
    runStatus,
    selectedTaskPreset.presetId,
  ]);
  const nextLikelyAgentStageStateIdentifier =
    getNextLikelyTaskFenceAgentStateIdentifier(
      currentAgentStageStateIdentifier,
    );
  const agentStageAuthoritativeEventIdentifier =
    activeScreen === "configure"
      ? isStarting
        ? "user-activated-fence"
        : "configuration-screen"
      : currentRunEvent?.eventId ?? "run-preparing";
  const allRunEventsHaveBeenPresented =
    runEvents.length > 0 && currentEventIndex >= runEvents.length - 1;
  const terminalOutcome = useMemo(
    () =>
      buildRunTerminalOutcome({
        runStatus,
        allRunEventsHaveBeenPresented,
        taskName: selectedTaskPreset.name,
        runSource,
        primaryDecisionKind:
          runEvidence?.allowedActionDecision.kind ?? null,
        primaryDecisionHumanReason:
          runEvidence?.allowedActionDecision.humanReason ?? null,
        finalEventExplanation:
          runEvents[runEvents.length - 1]?.plainLanguageExplanation ?? null,
        signedReceiptWasVerified: runEvidence?.receiptVerified === true,
      }),
    [
      allRunEventsHaveBeenPresented,
      runEvidence?.allowedActionDecision.humanReason,
      runEvidence?.allowedActionDecision.kind,
      runEvidence?.receiptVerified,
      runEvents,
      runSource,
      runStatus,
      selectedTaskPreset.name,
    ],
  );

  useEffect(() => {
    const voiceGuideWasJustEnabled =
      voiceGuide.voiceGuideIsEnabled &&
      !voiceGuideWasEnabledReference.current;
    voiceGuideWasEnabledReference.current = voiceGuide.voiceGuideIsEnabled;

    if (!voiceGuideWasJustEnabled || activeScreen !== "configure") {
      return;
    }

    if (configurationAgentStageStateIdentifier === "welcome") {
      voiceGuide.speakImmediately(
        getTaskFenceAgentStatePresentation("welcome").browserNarration,
      );
      return;
    }

    // Browsers require a user gesture before synthesized speech can begin.
    // Replaying the authored welcome state after the user enables Ai Voice
    // keeps its greeting attached to the corresponding welcome video.
    setConfigurationAgentStageStateIdentifier("welcome");
  }, [
    activeScreen,
    configurationAgentStageStateIdentifier,
    voiceGuide.speakImmediately,
    voiceGuide.voiceGuideIsEnabled,
  ]);

  useEffect(() => {
    if (
      terminalOutcome === null ||
      !voiceGuide.voiceGuideIsEnabled ||
      narratedTerminalOutcomeReference.current === terminalOutcome.aiCommentary
    ) {
      return;
    }

    narratedTerminalOutcomeReference.current = terminalOutcome.aiCommentary;
    const terminalNarrationTimer = window.setTimeout(() => {
      voiceGuide.queueNarration(terminalOutcome.aiCommentary);
    }, 500);

    return () => window.clearTimeout(terminalNarrationTimer);
  }, [
    terminalOutcome,
    voiceGuide.queueNarration,
    voiceGuide.voiceGuideIsEnabled,
  ]);

  useEffect(() => {
    if (
      activeScreen !== "observe" ||
      runStatus !== "running" ||
      lifecycleAgentStageStateOverride !== null ||
      currentEventIndex >= runEvents.length - 1
    ) {
      return;
    }

    const nextEventTimer = window.setTimeout(() => {
      setCurrentEventIndex((previousEventIndex) => previousEventIndex + 1);
    }, runEventPresentationDurationMilliseconds);

    return () => window.clearTimeout(nextEventTimer);
  }, [
    activeScreen,
    currentEventIndex,
    lifecycleAgentStageStateOverride,
    runStatus,
    runEvents.length,
  ]);

  useEffect(() => {
    const currentEvent = runEvents[currentEventIndex];
    const denialCanRequestReconsideration =
      currentEvent?.eventId === "protection-plan-denied" ||
      currentEvent?.eventId === "overreach-denied";

    if (
      activeScreen !== "observe" ||
      !denialCanRequestReconsideration ||
      !parameterBreachTestIsEnabled ||
      selectedTaskPreset.presetId !== "buy-an-item" ||
      parameterSelections.accessories !== "ask" ||
      reconsiderationRequest !== null
    ) {
      return;
    }

    const maximumTotalMinorUnits = Number(
      parameterSelections.maximumTotal ?? "10000",
    );
    setReconsiderationRequest(
      createProtectionPlanReconsiderationRequest({
        fenceId: runEvidence?.fenceId ?? "demoland-fence-preview",
        triggeringActionId:
          runEvidence === null
            ? "demoland-protection-plan-proposal"
            : `action-${runEvidence.runId}-protection-plan`,
        maximumTotalMinorUnits: Number.isFinite(maximumTotalMinorUnits)
          ? maximumTotalMinorUnits
          : 10_000,
        productSelection:
          parameterSelections.product ?? "wireless-headphones",
        quantity: Number(parameterSelections.quantity ?? "1"),
      }),
    );
    const previousRunEventIdentifier =
      runEvents[currentEventIndex - 1]?.eventId;
    setReconsiderationAgentStageStateIdentifier(
      previousRunEventIdentifier === "overreach-proposed"
        ? "overambitious-action-contained"
        : "overambitious-action-proposed",
    );
    setReconsiderationInteractionState("awaiting-user");
    setRunStatus("awaiting-user");
    boundaryAlertSound.playBoundaryAlert();
  }, [
    activeScreen,
    currentEventIndex,
    parameterSelections,
    parameterBreachTestIsEnabled,
    reconsiderationRequest,
    runEvents,
    runEvidence,
    selectedTaskPreset.presetId,
    boundaryAlertSound.playBoundaryAlert,
  ]);

  useEffect(() => {
    if (
      activeScreen === "observe" &&
      currentEventIndex >= runEvents.length - 1 &&
      runStatus === "running"
    ) {
      setRunStatus(terminalRunStatus);
    }
  }, [
    activeScreen,
    currentEventIndex,
    runStatus,
    runEvents.length,
    terminalRunStatus,
  ]);

  function narrateAgentStagePlayback(
    startedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ): void {
    const agentStatePresentation = getTaskFenceAgentStatePresentation(
      startedStateIdentifier,
    );

    // Each authored video represents exactly one known state. Speaking the
    // narration attached to that state keeps the voice synchronized with the
    // presentation without asking the model to infer meaning from the clip.
    voiceGuide.speakImmediately(agentStatePresentation.browserNarration);
  }

  function selectTaskPreset(presetId: string): void {
    const nextTaskPreset = taskPresets.find(
      (candidatePreset) => candidatePreset.presetId === presetId,
    );
    if (nextTaskPreset === undefined) {
      return;
    }

    setSelectedTaskPreset(nextTaskPreset);
    setParameterSelections(createDefaultTaskParameterSelections(nextTaskPreset));
    setParameterBreachTestIsEnabled(false);
    voiceGuide.speakImmediately(
      `${nextTaskPreset.name}. ${nextTaskPreset.menuDescription} ` +
        "Now move to Step 2 and select your parameters.",
    );
  }

  function updateParameterSelection(parameterId: string, value: string): void {
    setParameterSelections((currentSelections) => ({
      ...currentSelections,
      [parameterId]: value,
    }));
  }

  async function startRun(): Promise<void> {
    if (isStarting) {
      return;
    }

    setIsStarting(true);
    narratedTerminalOutcomeReference.current = null;
    boundaryAlertSound.armAlertSound();
    setCurrentEventIndex(0);
    setRunStatus("running");
    setRunEvidence(null);
    setFallbackReason(null);
    setControlMessage(null);
    setReconsiderationRequest(null);
    setReconsiderationInteractionState("awaiting-user");
    setReconsiderationAgentStageStateIdentifier(
      "overambitious-action-proposed",
    );
    setLifecycleAgentStageStateOverride(null);
    setConfigurationAgentStageStateIdentifier("receiving-task");

    try {
      if (selectedTaskPreset.presetId === "buy-an-item") {
        const brokerResponse = await runPurchaseThroughLocalBroker(
          parameterSelections,
          parameterBreachTestIsEnabled,
          turnstileToken,
        );
        setRunEvents(brokerResponse.events);
        setRunEvidence(brokerResponse);
        setRunSource("real-local-broker");
        setTerminalRunStatus(
          brokerResponse.status === "completed"
            ? "complete"
            : brokerResponse.status,
        );
      } else {
        setRunEvents(simulatedRunEvents);
        setRunSource("scripted-fallback");
        setTerminalRunStatus("complete");
        setFallbackReason(
          `${selectedTaskPreset.name} still uses its clearly labeled scripted provider path while its adapter is built.`,
        );
      }
    } catch (brokerError) {
      setRunEvents(simulatedRunEvents);
      setRunSource("scripted-fallback");
      setTerminalRunStatus("complete");
      setFallbackReason(
        "The verified local broker path was unavailable, so TaskFence loaded its safe scripted demonstration. No external effects were attempted.",
      );
    } finally {
      if (configuredTurnstileSiteKey !== null) {
        setTurnstileResetSequence((currentSequence) => currentSequence + 1);
      }
      setActiveScreen("observe");
      setIsStarting(false);
    }
  }

  function resetDemo(): void {
    voiceGuide.cancelNarration();
    narratedTerminalOutcomeReference.current = null;
    setCurrentEventIndex(0);
    setRunStatus("running");
    setTerminalRunStatus("complete");
    setRunEvents([]);
    setRunEvidence(null);
    setRunSource("scripted-fallback");
    setFallbackReason(null);
    setControlMessage(null);
    setReconsiderationRequest(null);
    setParameterBreachTestIsEnabled(false);
    setReconsiderationInteractionState("awaiting-user");
    setReconsiderationAgentStageStateIdentifier(
      "overambitious-action-proposed",
    );
    setLifecycleAgentStageStateOverride(null);
    setConfigurationAgentStageStateIdentifier("welcome");
    setActiveScreen("configure");
  }

  function declineReconsideration(): void {
    setReconsiderationInteractionState("declined");
    setRunStatus("running");
    setControlMessage(
      "USER DECISION RECORDED - original Fence preserved; denied add-on remains denied.",
    );
  }

  function reviewReplacementFence(): void {
    if (reconsiderationRequest === null) {
      return;
    }
    setReconsiderationInteractionState("reviewing-replacement");
    setRunStatus("awaiting-user");
  }

  function keepOriginalFence(): void {
    setReconsiderationInteractionState("awaiting-user");
    setReconsiderationAgentStageStateIdentifier(
      "awaiting-reconsideration-decision",
    );
  }

  function handleAgentStagePlaybackEnded(
    completedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ): void {
    if (
      activeScreen === "configure" &&
      completedStateIdentifier === "welcome"
    ) {
      setConfigurationAgentStageStateIdentifier("idle");
      return;
    }

    if (
      lifecycleAgentStageStateOverride === "fence-resumed" &&
      completedStateIdentifier === "fence-resumed"
    ) {
      setLifecycleAgentStageStateOverride(null);
      return;
    }

    if (
      activeScreen !== "observe" ||
      runStatus !== "awaiting-user" ||
      reconsiderationRequest === null
    ) {
      return;
    }

    if (completedStateIdentifier === "overambitious-action-proposed") {
      setReconsiderationAgentStageStateIdentifier(
        "overambitious-action-contained",
      );
      return;
    }

    if (completedStateIdentifier === "overambitious-action-contained") {
      setReconsiderationAgentStageStateIdentifier(
        "awaiting-reconsideration-decision",
      );
    }
  }

  async function applyLifecycleControl(
    action: "pause" | "resume" | "revoke",
  ): Promise<void> {
    setControlMessage(null);

    if (runSource === "scripted-fallback" || runEvidence === null) {
      setRunStatus(
        action === "pause" ? "paused" : action === "resume" ? "running" : "revoked",
      );
      setLifecycleAgentStageStateOverride(
        action === "pause"
          ? "fence-paused"
          : action === "resume"
            ? "fence-resumed"
            : "fence-revoked",
      );
      setControlMessage(
        "SCRIPTED LIFECYCLE CONTROL - no authoritative ledger changed.",
      );
      return;
    }

    try {
      const controlResponse = await controlPurchaseThroughLocalBroker({
        runId: runEvidence.runId,
        action,
      });
      setRunEvidence((currentEvidence) =>
        currentEvidence === null
          ? currentEvidence
          : {
              ...currentEvidence,
              meterSnapshot: controlResponse.meterSnapshot,
            },
      );
      setRunStatus(
        action === "pause" ? "paused" : action === "resume" ? "running" : "revoked",
      );
      setLifecycleAgentStageStateOverride(
        action === "pause"
          ? "fence-paused"
          : action === "resume"
            ? "fence-resumed"
            : "fence-revoked",
      );
      setControlMessage(controlResponse.truthLabel);
    } catch (controlError) {
      setControlMessage(
        controlError instanceof Error
          ? `CONTROL FAILED CLOSED: ${controlError.message}`
          : "CONTROL FAILED CLOSED: The lifecycle transition was not verified.",
      );
    }
  }

  return (
    <div
      className={`app-shell${
        overAmbitiousActionInterceptIsActive
          ? " rogue-intercept-active"
          : ""
      }`}
    >
      {overAmbitiousActionInterceptIsActive ? (
        <div className="rogue-screen-effect" aria-hidden="true">
          <div className="rogue-alert-lightbar">
            <span>BOUNDARY BREACH CONTAINED</span>
            <span>PROVIDER ACCESS LOCKED</span>
          </div>
        </div>
      ) : null}
      <header className="site-header">
        <a className="brand" href="#top" aria-label="TaskFence Ai home">
          <span className="brand-seal-image" aria-hidden="true">
            <Image
              src="/branding/taskfence-ai-solid-gold-ionic-scrollwork-tfa-header-seal-512.webp"
              alt=""
              width={64}
              height={64}
              priority
            />
          </span>
          <span>TaskFence Ai</span>
        </a>
        <div className="header-status">
          <span className="header-local-agent">LOCAL AGENT CONTROL</span>
          <VoiceGuideControl
            isAvailable={voiceGuide.speechSynthesisIsAvailable}
            isEnabled={voiceGuide.voiceGuideIsEnabled}
            isSpeaking={voiceGuide.voiceGuideIsSpeaking}
            selectedVoiceName={voiceGuide.selectedVoiceName}
            onToggle={voiceGuide.toggleVoiceGuide}
          />
          <span className="demo-mode-pill">
            <span className="status-dot" /> DEMOLAND
          </span>
        </div>
      </header>

      <div id="top">
        {activeScreen === "configure" ? (
          <TaskConfigurator
            taskPresets={taskPresets}
            selectedTaskPreset={selectedTaskPreset}
            parameterSelections={parameterSelections}
            onTaskPresetChange={selectTaskPreset}
            onParameterChange={updateParameterSelection}
            onStart={startRun}
            isStarting={isStarting}
            voiceGuideIsEnabled={voiceGuide.voiceGuideIsEnabled}
            onNarrationSchedule={voiceGuide.scheduleNarration}
            onNarrationCancel={voiceGuide.cancelScheduledNarration}
            parameterBreachTestIsEnabled={parameterBreachTestIsEnabled}
            onToggleParameterBreachTest={() =>
              setParameterBreachTestIsEnabled(
                (currentSetting) => !currentSetting,
              )
            }
            alertSoundIsEnabled={boundaryAlertSound.alertSoundIsEnabled}
            onToggleAlertSound={boundaryAlertSound.toggleAlertSound}
            agentStageStateIdentifier={currentAgentStageStateIdentifier}
            agentStageNextLikelyStateIdentifier={
              nextLikelyAgentStageStateIdentifier
            }
            agentStageAuthoritativeEventIdentifier={
              agentStageAuthoritativeEventIdentifier
            }
            onAgentStagePlaybackStarted={narrateAgentStagePlayback}
            onAgentStagePlaybackEnded={handleAgentStagePlaybackEnded}
            turnstileSiteKey={configuredTurnstileSiteKey}
            turnstileToken={turnstileToken}
            turnstileResetSequence={turnstileResetSequence}
            onTurnstileTokenChange={setTurnstileToken}
          />
        ) : (
          <RunObserver
            taskPreset={selectedTaskPreset}
            parameterSelections={parameterSelections}
            events={runEvents}
            currentEventIndex={currentEventIndex}
            runStatus={runStatus}
            runSource={runSource}
            runEvidence={runEvidence}
            fallbackReason={fallbackReason}
            controlMessage={controlMessage}
            reconsiderationRequest={reconsiderationRequest}
            reconsiderationInteractionState={reconsiderationInteractionState}
            onPause={() => applyLifecycleControl("pause")}
            onResume={() => applyLifecycleControl("resume")}
            onRevoke={() => applyLifecycleControl("revoke")}
            onReset={resetDemo}
            onDeclineReconsideration={declineReconsideration}
            onReviewReplacementFence={reviewReplacementFence}
            onKeepOriginalFence={keepOriginalFence}
            agentStageStateIdentifier={currentAgentStageStateIdentifier}
            agentStageNextLikelyStateIdentifier={
              nextLikelyAgentStageStateIdentifier
            }
            agentStageAuthoritativeEventIdentifier={
              agentStageAuthoritativeEventIdentifier
            }
            onAgentStagePlaybackStarted={narrateAgentStagePlayback}
            onAgentStagePlaybackEnded={handleAgentStagePlaybackEnded}
            terminalOutcome={terminalOutcome}
          />
        )}
      </div>
    </div>
  );
}
