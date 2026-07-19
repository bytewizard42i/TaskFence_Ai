"use client";

import { useEffect, useRef } from "react";
import type { TaskFenceAgentVideoStateIdentifier } from "../lib/taskfence-agent-state-presentation";
import { TaskFenceAgentStage } from "./TaskFenceAgentStage";

interface CompactClaraWelcomeStageProps {
  authoritativeEventIdentifier: string;
  authoritativeStateIdentifier: TaskFenceAgentVideoStateIdentifier;
  onFirstVisibleEntry: () => void;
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
  onFirstVisibleEntry,
  onStatePlaybackEnded,
  onStatePlaybackStarted,
}: CompactClaraWelcomeStageProps) {
  const welcomeStageVisibilityTargetReference =
    useRef<HTMLDivElement | null>(null);
  const visibleEntryHasBeenReportedReference = useRef(false);
  const welcomeStageIsSubstantiallyVisibleReference = useRef(false);

  useEffect(() => {
    const welcomeStageVisibilityTarget =
      welcomeStageVisibilityTargetReference.current;
    if (welcomeStageVisibilityTarget === null) {
      return;
    }

    function reportFirstVisibleEntry(): void {
      if (
        visibleEntryHasBeenReportedReference.current ||
        !welcomeStageIsSubstantiallyVisibleReference.current
      ) {
        return;
      }

      visibleEntryHasBeenReportedReference.current = true;
      onFirstVisibleEntry();
    }

    if (!("IntersectionObserver" in window)) {
      welcomeStageIsSubstantiallyVisibleReference.current = true;
      reportFirstVisibleEntry();
      return;
    }

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const currentEntry = entries[entries.length - 1];
        welcomeStageIsSubstantiallyVisibleReference.current =
          currentEntry !== undefined && currentEntry.intersectionRatio >= 0.85;

        if (welcomeStageIsSubstantiallyVisibleReference.current) {
          reportFirstVisibleEntry();
        }

        if (visibleEntryHasBeenReportedReference.current) {
          visibilityObserver.disconnect();
        }
      },
      { threshold: [0, 0.85, 1] },
    );

    visibilityObserver.observe(welcomeStageVisibilityTarget);
    return () => visibilityObserver.disconnect();
  }, [onFirstVisibleEntry]);

  return (
    <div className="compact-clara-welcome-stage">
      <div
        className="compact-clara-welcome-visibility-target"
        ref={welcomeStageVisibilityTargetReference}
      >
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
