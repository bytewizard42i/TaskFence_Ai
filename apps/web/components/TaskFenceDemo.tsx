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
  getTaskFenceAgentStatePresentation,
  resolveTaskFenceAgentStateIdentifierForRunEvent,
  type TaskFenceAgentVideoStateIdentifier,
} from "../lib/taskfence-agent-state-presentation";
import { runPurchaseThroughLocalBroker } from "../lib/taskfence-broker-client";
import { controlPurchaseThroughLocalBroker } from "../lib/taskfence-broker-client";
import { buildRunTerminalOutcome } from "../lib/run-terminal-outcome";
import {
  runTimelineCanAdvanceAfterPresentation,
  runTimelineHasCompletedEveryEvent,
} from "../lib/run-timeline-sequencing";
import { RunObserver, type DemoRunStatus } from "./RunObserver";
import { MovableClaraCompanion } from "./MovableClaraCompanion";
import { OperatorNotificationCenter } from "./OperatorNotificationCenter";
import { OperatorNotificationTransition } from "./OperatorNotificationTransition";
import { TaskFenceConnectionOverview } from "./TaskFenceConnectionOverview";
import type { ReconsiderationInteractionState } from "./ReconsiderationIntercept";
import { TaskConfigurator } from "./TaskConfigurator";
import { VoiceGuideControl } from "./VoiceGuideControl";

const taskPresets: DemoTaskPreset[] = DEMO_TASK_PRESETS;
const narrationFallbackPresentationDurationMilliseconds = 6_250;
const completedTimelineStepDwellMilliseconds = 420;
const welcomeSequenceFailsafeDurationMilliseconds = 15_000;
const configuredTurnstileSiteKey =
  process.env.NEXT_PUBLIC_TASKFENCE_TURNSTILE_SITE_KEY?.trim() || null;

type ReconsiderationAgentStageStateIdentifier =
  | "overambitious-action-proposed"
  | "overambitious-action-contained"
  | "awaiting-reconsideration-decision";

export function TaskFenceDemo() {
  const voiceGuide = useBritishVoiceGuide();
  const boundaryAlertSound = useBoundaryAlertSound();
  const welcomeSequenceHasBeenInitiatedReference = useRef(false);
  const welcomeNarrationRequestHasBeenHandledReference = useRef(false);
  const narratedTerminalOutcomeReference = useRef<string | null>(null);
  const shouldReturnToTaskPickerAfterResetReference = useRef(false);
  const shouldScrollToExecutionTimelineAfterStartReference = useRef(false);
  const agentStagePresentationCompletionHandlerReference = useRef<
    (completedStateIdentifier: TaskFenceAgentVideoStateIdentifier) => void
  >(() => undefined);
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
  const [
    currentRunEventPresentationHasCompleted,
    setCurrentRunEventPresentationHasCompleted,
  ] = useState(false);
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
  const [claraCompanionIsVisible, setClaraCompanionIsVisible] =
    useState(false);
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
  ] = useState<TaskFenceAgentVideoStateIdentifier>("idle");
  const [welcomeNarrationHasSettled, setWelcomeNarrationHasSettled] =
    useState(false);
  const [welcomeVideoPlaybackHasEnded, setWelcomeVideoPlaybackHasEnded] =
    useState(false);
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
  const agentStageAuthoritativeEventIdentifier =
    activeScreen === "configure"
      ? isStarting
        ? "user-activated-fence"
        : "configuration-screen"
      : currentRunEvent?.eventId ?? "run-preparing";
  const allRunEventsHaveBeenPresented =
    runTimelineHasCompletedEveryEvent(currentEventIndex, runEvents.length);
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
    if (
      activeScreen !== "configure" ||
      !shouldReturnToTaskPickerAfterResetReference.current
    ) {
      return;
    }

    shouldReturnToTaskPickerAfterResetReference.current = false;

    /*
     * The task picker is removed from the document while the observer is
     * visible. Waiting until React has restored the configuration screen
     * ensures the browser has a real destination before attempting to scroll.
     */
    const scrollAnimationFrameIdentifier = window.requestAnimationFrame(() => {
      document.getElementById("task-picker")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    return () => window.cancelAnimationFrame(scrollAnimationFrameIdentifier);
  }, [activeScreen]);

  useEffect(() => {
    if (
      activeScreen !== "observe" ||
      !shouldScrollToExecutionTimelineAfterStartReference.current
    ) {
      return;
    }

    shouldScrollToExecutionTimelineAfterStartReference.current = false;

    /*
     * The Execution Timeline does not exist until React replaces the task
     * configurator with the observer. Waiting one animation frame guarantees
     * that the user's Execute action has a mounted destination before the
     * smooth scroll begins.
     */
    const scrollAnimationFrameIdentifier = window.requestAnimationFrame(() => {
      document.getElementById("execution-timeline")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
        inline: "nearest",
      });
    });

    return () => window.cancelAnimationFrame(scrollAnimationFrameIdentifier);
  }, [activeScreen]);

  useEffect(() => {
    if (
      activeScreen !== "configure" ||
      configurationAgentStageStateIdentifier !== "welcome"
    ) {
      return;
    }

    if (welcomeNarrationHasSettled && welcomeVideoPlaybackHasEnded) {
      setConfigurationAgentStageStateIdentifier("idle");
      return;
    }

    // Mobile browsers sometimes leave speech synthesis pending without
    // emitting either completion or error. This bounded failsafe prevents a
    // permanently stuck welcome while still allowing the full authored video
    // and normal narration ample time to finish.
    const welcomeSequenceFailsafeTimer = window.setTimeout(() => {
      voiceGuide.cancelNarration();
      setConfigurationAgentStageStateIdentifier("idle");
    }, welcomeSequenceFailsafeDurationMilliseconds);

    return () => window.clearTimeout(welcomeSequenceFailsafeTimer);
  }, [
    activeScreen,
    configurationAgentStageStateIdentifier,
    voiceGuide.cancelNarration,
    welcomeNarrationHasSettled,
    welcomeVideoPlaybackHasEnded,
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
    const timelineCanAdvance = runTimelineCanAdvanceAfterPresentation({
      activeScreen,
      currentEventIndex,
      currentEventPresentationHasCompleted:
        currentRunEventPresentationHasCompleted,
      eventCount: runEvents.length,
      lifecyclePresentationOverrideIsActive:
        lifecycleAgentStageStateOverride !== null,
      runStatus,
    });

    if (!timelineCanAdvance) {
      return;
    }

    const nextEventTimer = window.setTimeout(() => {
      setCurrentRunEventPresentationHasCompleted(false);
      setCurrentEventIndex((previousEventIndex) => previousEventIndex + 1);
    }, completedTimelineStepDwellMilliseconds);

    return () => window.clearTimeout(nextEventTimer);
  }, [
    activeScreen,
    currentEventIndex,
    currentRunEventPresentationHasCompleted,
    lifecycleAgentStageStateOverride,
    runStatus,
    runEvents.length,
  ]);

  useEffect(() => {
    if (
      activeScreen !== "observe" ||
      runStatus !== "running" ||
      lifecycleAgentStageStateOverride !== null ||
      currentRunEventPresentationHasCompleted ||
      currentEventIndex >= runEvents.length ||
      (voiceGuide.voiceGuideIsEnabled &&
        voiceGuide.speechSynthesisIsAvailable)
    ) {
      return;
    }

    // If browser narration is muted or unavailable, TaskFence remains usable.
    // The authored video normally supplies the completion signal, while this
    // watchdog also covers reduced-motion posters and looping media fallbacks.
    const narrationFallbackTimer = window.setTimeout(() => {
      setCurrentRunEventPresentationHasCompleted(true);
    }, narrationFallbackPresentationDurationMilliseconds);

    return () => window.clearTimeout(narrationFallbackTimer);
  }, [
    activeScreen,
    currentEventIndex,
    currentRunEventPresentationHasCompleted,
    lifecycleAgentStageStateOverride,
    runStatus,
    runEvents.length,
    voiceGuide.speechSynthesisIsAvailable,
    voiceGuide.voiceGuideIsEnabled,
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
      runEvents.length > 0 &&
      currentEventIndex >= runEvents.length &&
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
    if (
      activeScreen === "configure" &&
      startedStateIdentifier !== "welcome"
    ) {
      return;
    }

    const agentStatePresentation = getTaskFenceAgentStatePresentation(
      startedStateIdentifier,
    );

    if (
      activeScreen === "configure" &&
      startedStateIdentifier === "welcome"
    ) {
      if (welcomeNarrationRequestHasBeenHandledReference.current) {
        return;
      }

      welcomeNarrationRequestHasBeenHandledReference.current = true;
      const welcomeNarrationStarted = voiceGuide.speakImmediately(
        agentStatePresentation.browserNarration,
        {
          onNarrationSettled: () => setWelcomeNarrationHasSettled(true),
        },
      );

      if (!welcomeNarrationStarted) {
        setWelcomeNarrationHasSettled(true);
      }
      return;
    }

    // Each authored video represents exactly one known state. Speaking the
    // narration attached to that state keeps the voice synchronized with the
    // presentation without asking the model to infer meaning from the clip.
    voiceGuide.speakImmediately(agentStatePresentation.browserNarration, {
      onNarrationSettled: () => {
        agentStagePresentationCompletionHandlerReference.current(
          startedStateIdentifier,
        );
      },
    });
  }

  function initiateWelcomeFromUserActivation(): void {
    if (welcomeSequenceHasBeenInitiatedReference.current) {
      return;
    }

    welcomeSequenceHasBeenInitiatedReference.current = true;
    welcomeNarrationRequestHasBeenHandledReference.current = true;
    setWelcomeNarrationHasSettled(false);
    setWelcomeVideoPlaybackHasEnded(false);

    /*
     * Desktop browsers permit muted video to autoplay but may block speech
     * that begins only because an IntersectionObserver fired. Starting the
     * narration directly from Clara's explicit welcome button gives the
     * browser the user activation it requires while the later video `onPlay`
     * callback remains presentation-only and cannot duplicate this sentence.
     */
    const welcomePresentation = getTaskFenceAgentStatePresentation("welcome");
    const welcomeNarrationStarted = voiceGuide.speakImmediately(
      welcomePresentation.browserNarration,
      {
        onNarrationSettled: () => setWelcomeNarrationHasSettled(true),
      },
    );
    if (!welcomeNarrationStarted) {
      setWelcomeNarrationHasSettled(true);
    }

    setConfigurationAgentStageStateIdentifier("welcome");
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

    shouldScrollToExecutionTimelineAfterStartReference.current = true;
    setIsStarting(true);
    narratedTerminalOutcomeReference.current = null;
    setClaraCompanionIsVisible(true);
    boundaryAlertSound.armAlertSound();
    setCurrentEventIndex(0);
    setCurrentRunEventPresentationHasCompleted(false);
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
    setCurrentRunEventPresentationHasCompleted(false);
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
    // The authored welcome sequence is limited to one scroll-triggered playback
    // per page visit. Returning from a completed run therefore restores the
    // waiting state instead of replaying the welcome automatically.
    setConfigurationAgentStageStateIdentifier("idle");
    setClaraCompanionIsVisible(false);
    shouldReturnToTaskPickerAfterResetReference.current = true;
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

  function handleAgentStagePresentationCompleted(
    completedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ): void {
    const expectedTimelineStateIdentifier =
      resolveTaskFenceAgentStateIdentifierForRunEvent(
        runEvents[currentEventIndex]?.eventId,
      );

    if (
      activeScreen === "observe" &&
      lifecycleAgentStageStateOverride === null &&
      currentEventIndex < runEvents.length &&
      completedStateIdentifier === expectedTimelineStateIdentifier
    ) {
      setCurrentRunEventPresentationHasCompleted(true);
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

  function handleAgentStagePlaybackEnded(
    completedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ): void {
    if (
      activeScreen === "configure" &&
      completedStateIdentifier === "welcome"
    ) {
      setWelcomeVideoPlaybackHasEnded(true);
      return;
    }

    if (
      voiceGuide.voiceGuideIsEnabled &&
      voiceGuide.speechSynthesisIsAvailable
    ) {
      return;
    }

    handleAgentStagePresentationCompleted(completedStateIdentifier);
  }

  // Browser speech completion callbacks may fire after another React render.
  // Keeping this ref current makes those callbacks apply the latest run and
  // reconsideration state instead of a stale snapshot from playback start.
  agentStagePresentationCompletionHandlerReference.current =
    handleAgentStagePresentationCompleted;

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
          <span className="brand-logo-image" aria-hidden="true">
            <Image
              src="/branding/taskfence-ai-neon-yellow-shield-blue-tfa-logo.svg"
              alt=""
              width={80}
              height={80}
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
            <span className="status-dot" /> REALDEAL SHOPPING DEMO
          </span>
        </div>
      </header>

      {claraCompanionIsVisible ? (
        <MovableClaraCompanion
          agentStageStateIdentifier={currentAgentStageStateIdentifier}
          agentStageAuthoritativeEventIdentifier={
            agentStageAuthoritativeEventIdentifier
          }
          onAgentStagePlaybackStarted={narrateAgentStagePlayback}
          onAgentStagePlaybackEnded={handleAgentStagePlaybackEnded}
        />
      ) : null}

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
            onNarrationSchedule={
              configurationAgentStageStateIdentifier === "welcome"
                ? () => undefined
                : voiceGuide.scheduleNarration
            }
            onNarrationCancel={voiceGuide.cancelScheduledNarration}
            parameterBreachTestIsEnabled={parameterBreachTestIsEnabled}
            onToggleParameterBreachTest={() =>
              setParameterBreachTestIsEnabled(
                (currentSetting) => !currentSetting,
              )
            }
            alertSoundIsEnabled={boundaryAlertSound.alertSoundIsEnabled}
            onToggleAlertSound={boundaryAlertSound.toggleAlertSound}
            welcomeStageStateIdentifier={
              configurationAgentStageStateIdentifier
            }
            welcomeStageAuthoritativeEventIdentifier={
              agentStageAuthoritativeEventIdentifier
            }
            onWelcomeActivationRequested={initiateWelcomeFromUserActivation}
            onWelcomeStagePlaybackStarted={narrateAgentStagePlayback}
            onWelcomeStagePlaybackEnded={handleAgentStagePlaybackEnded}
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
            terminalOutcome={terminalOutcome}
          />
        )}
      </div>
      <OperatorNotificationTransition />
      <TaskFenceConnectionOverview />
      <OperatorNotificationCenter />
    </div>
  );
}
