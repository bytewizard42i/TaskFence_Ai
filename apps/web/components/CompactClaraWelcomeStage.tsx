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
  const welcomeStageContainerReference = useRef<HTMLDivElement | null>(null);
  const visibleEntryHasBeenReportedReference = useRef(false);

  useEffect(() => {
    const welcomeStageContainer = welcomeStageContainerReference.current;
    if (welcomeStageContainer === null) {
      return;
    }

    function reportFirstVisibleEntry(): void {
      if (visibleEntryHasBeenReportedReference.current) {
        return;
      }

      visibleEntryHasBeenReportedReference.current = true;
      onFirstVisibleEntry();
    }

    if (!("IntersectionObserver" in window)) {
      reportFirstVisibleEntry();
      return;
    }

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          reportFirstVisibleEntry();
          visibilityObserver.disconnect();
        }
      },
      { threshold: 0.55 },
    );

    visibilityObserver.observe(welcomeStageContainer);
    return () => visibilityObserver.disconnect();
  }, [onFirstVisibleEntry]);

  return (
    <div
      className="compact-clara-welcome-stage"
      ref={welcomeStageContainerReference}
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
  );
}
