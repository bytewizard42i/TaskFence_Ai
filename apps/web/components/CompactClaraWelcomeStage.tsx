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
  const userHasScrolledReference = useRef(false);
  const welcomeStageIsSubstantiallyVisibleReference = useRef(false);

  useEffect(() => {
    const welcomeStageContainer = welcomeStageContainerReference.current;
    if (welcomeStageContainer === null) {
      return;
    }

    function reportFirstDeliberateVisibleEntry(): void {
      if (
        visibleEntryHasBeenReportedReference.current ||
        !userHasScrolledReference.current ||
        !welcomeStageIsSubstantiallyVisibleReference.current
      ) {
        return;
      }

      visibleEntryHasBeenReportedReference.current = true;
      onFirstVisibleEntry();
    }

    function recordUserScroll(): void {
      userHasScrolledReference.current = true;
      reportFirstDeliberateVisibleEntry();
    }

    window.addEventListener("scroll", recordUserScroll, { passive: true });

    if (!("IntersectionObserver" in window)) {
      welcomeStageIsSubstantiallyVisibleReference.current = true;
      return () => window.removeEventListener("scroll", recordUserScroll);
    }

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const currentEntry = entries[entries.length - 1];
        welcomeStageIsSubstantiallyVisibleReference.current =
          currentEntry !== undefined && currentEntry.intersectionRatio >= 0.9;

        if (welcomeStageIsSubstantiallyVisibleReference.current) {
          reportFirstDeliberateVisibleEntry();
        }

        if (visibleEntryHasBeenReportedReference.current) {
          visibilityObserver.disconnect();
        }
      },
      { threshold: [0, 0.9, 1] },
    );

    visibilityObserver.observe(welcomeStageContainer);
    return () => {
      visibilityObserver.disconnect();
      window.removeEventListener("scroll", recordUserScroll);
    };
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
