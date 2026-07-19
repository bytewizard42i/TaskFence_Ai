"use client";

import { useEffect, useRef, useState } from "react";
import type { TaskFenceAgentVideoStateIdentifier } from "../lib/taskfence-agent-state-presentation";
import { TaskFenceAgentStage } from "./TaskFenceAgentStage";

interface CompactClaraWelcomeStageProps {
  authoritativeEventIdentifier: string;
  authoritativeStateIdentifier: TaskFenceAgentVideoStateIdentifier;
  onWelcomeActivationRequested: () => void;
  onStatePlaybackEnded: (
    completedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ) => void;
  onStatePlaybackStarted: (
    startedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ) => void;
}

/**
 * Clara's welcome viewport is intentionally separate from the movable live-run
 * companion. It can observe only whether its own presentation surface is on
 * screen. That visual fact never grants authority or changes a Fence.
 */
export function CompactClaraWelcomeStage({
  authoritativeEventIdentifier,
  authoritativeStateIdentifier,
  onWelcomeActivationRequested,
  onStatePlaybackEnded,
  onStatePlaybackStarted,
}: CompactClaraWelcomeStageProps) {
  const welcomeStageVisibilityTargetReference =
    useRef<HTMLDivElement | null>(null);
  const welcomeActivationCallbackReference = useRef(
    onWelcomeActivationRequested,
  );
  const visibleEntryHasBeenReportedReference = useRef(false);
  const welcomeStageIsSubstantiallyVisibleReference = useRef(false);
  const [welcomeActivationIsAvailable, setWelcomeActivationIsAvailable] =
    useState(false);

  useEffect(() => {
    welcomeActivationCallbackReference.current = onWelcomeActivationRequested;
  }, [onWelcomeActivationRequested]);

  useEffect(() => {
    const welcomeStageVisibilityTarget =
      welcomeStageVisibilityTargetReference.current;
    if (welcomeStageVisibilityTarget === null) {
      return;
    }

    function offerUserActivatedWelcome(): void {
      if (
        visibleEntryHasBeenReportedReference.current ||
        !welcomeStageIsSubstantiallyVisibleReference.current
      ) {
        return;
      }
      setWelcomeActivationIsAvailable(true);
    }

    if (!("IntersectionObserver" in window)) {
      welcomeStageIsSubstantiallyVisibleReference.current = true;
      offerUserActivatedWelcome();
      return;
    }

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const currentEntry = entries[entries.length - 1];
        welcomeStageIsSubstantiallyVisibleReference.current =
          currentEntry !== undefined && currentEntry.intersectionRatio >= 0.85;

        if (welcomeStageIsSubstantiallyVisibleReference.current) {
          offerUserActivatedWelcome();
        }
      },
      { threshold: [0, 0.85, 1] },
    );

    visibilityObserver.observe(welcomeStageVisibilityTarget);
    return () => visibilityObserver.disconnect();
  }, []);

  function beginWelcomeFromUserActivation(): void {
    if (
      visibleEntryHasBeenReportedReference.current ||
      !welcomeStageIsSubstantiallyVisibleReference.current
    ) {
      return;
    }

    visibleEntryHasBeenReportedReference.current = true;
    setWelcomeActivationIsAvailable(false);
    welcomeActivationCallbackReference.current();
  }

  return (
    <div className="compact-clara-welcome-stage">
      <div
        className="compact-clara-welcome-visibility-target"
        ref={welcomeStageVisibilityTargetReference}
      >
        {welcomeActivationIsAvailable &&
        authoritativeStateIdentifier === "idle" ? (
          <button
            className="clara-welcome-activation-button"
            type="button"
            onClick={beginWelcomeFromUserActivation}
          >
            <strong>Click for welcome</strong>
            <span>Starts Clara&apos;s synchronized Ai narration</span>
          </button>
        ) : null}
        <TaskFenceAgentStage
          authoritativeStateIdentifier={authoritativeStateIdentifier}
          authoritativeEventIdentifier={authoritativeEventIdentifier}
          nextLikelyStateIdentifier={null}
          presentationMode="configuration"
          onStatePlaybackStarted={onStatePlaybackStarted}
          onStatePlaybackEnded={onStatePlaybackEnded}
        />
      </div>
    </div>
  );
}
