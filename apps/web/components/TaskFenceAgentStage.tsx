"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  getTaskFenceAgentStatePresentation,
  type TaskFenceAgentVideoStateIdentifier,
} from "../lib/taskfence-agent-state-presentation";

interface TaskFenceAgentStageProps {
  authoritativeStateIdentifier: TaskFenceAgentVideoStateIdentifier;
  authoritativeEventIdentifier: string;
  nextLikelyStateIdentifier: TaskFenceAgentVideoStateIdentifier | null;
  presentationMode: "configuration" | "observer" | "activity";
  onStatePlaybackStarted?: (
    startedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ) => void;
  onStatePlaybackEnded?: (
    completedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ) => void;
}

const departingVideoCrossfadeDurationMilliseconds = 620;
const staticPosterStatePresentationDurationMilliseconds = 1_800;

function useUserPrefersReducedMotion(): boolean {
  const [userPrefersReducedMotion, setUserPrefersReducedMotion] =
    useState(false);

  useEffect(() => {
    const reducedMotionMediaQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const synchronizeReducedMotionPreference = () => {
      setUserPrefersReducedMotion(reducedMotionMediaQuery.matches);
    };

    synchronizeReducedMotionPreference();
    reducedMotionMediaQuery.addEventListener(
      "change",
      synchronizeReducedMotionPreference,
    );

    return () => {
      reducedMotionMediaQuery.removeEventListener(
        "change",
        synchronizeReducedMotionPreference,
      );
    };
  }, []);

  return userPrefersReducedMotion;
}

/**
 * The Agent Stage is a presentation surface, never an enforcement oracle. Its
 * state identifier is selected by TaskFenceDemo from schema-validated broker
 * events and lifecycle controls. The component cannot infer state from the
 * video, narration, model prose, or visual effects.
 */
export function TaskFenceAgentStage({
  authoritativeStateIdentifier,
  authoritativeEventIdentifier,
  nextLikelyStateIdentifier,
  presentationMode,
  onStatePlaybackStarted,
  onStatePlaybackEnded,
}: TaskFenceAgentStageProps) {
  const userPrefersReducedMotion = useUserPrefersReducedMotion();
  const activeVideoElementReference = useRef<HTMLVideoElement | null>(null);
  const activeStateIdentifierReference =
    useRef<TaskFenceAgentVideoStateIdentifier>(authoritativeStateIdentifier);
  const activeEventIdentifierReference = useRef(authoritativeEventIdentifier);
  const lastReportedPlaybackKeyReference = useRef<string | null>(null);
  const playbackStartedCallbackReference = useRef(onStatePlaybackStarted);
  const playbackEndedCallbackReference = useRef(onStatePlaybackEnded);
  const [activeStateIdentifier, setActiveStateIdentifier] =
    useState<TaskFenceAgentVideoStateIdentifier>(authoritativeStateIdentifier);
  const [activePresentationEventIdentifier, setActivePresentationEventIdentifier] =
    useState(authoritativeEventIdentifier);
  const [departingStateIdentifier, setDepartingStateIdentifier] =
    useState<TaskFenceAgentVideoStateIdentifier | null>(null);
  const [activeVideoIsReady, setActiveVideoIsReady] = useState(false);
  const [
    videoPlaybackFailureStateIdentifiers,
    setVideoPlaybackFailureStateIdentifiers,
  ] = useState<Set<TaskFenceAgentVideoStateIdentifier>>(() => new Set());

  useEffect(() => {
    const previousActiveStateIdentifier =
      activeStateIdentifierReference.current;
    const previousActiveEventIdentifier = activeEventIdentifierReference.current;
    if (
      previousActiveStateIdentifier === authoritativeStateIdentifier &&
      previousActiveEventIdentifier === authoritativeEventIdentifier
    ) {
      return;
    }

    activeEventIdentifierReference.current = authoritativeEventIdentifier;
    setActiveVideoIsReady(false);

    // Several verified run events can intentionally map to the same visual
    // state. Changing the event still remounts and replays the corresponding
    // one-action clip, while a state change additionally receives a crossfade.
    if (previousActiveStateIdentifier === authoritativeStateIdentifier) {
      setActivePresentationEventIdentifier(authoritativeEventIdentifier);
      return;
    }

    activeStateIdentifierReference.current = authoritativeStateIdentifier;
    setDepartingStateIdentifier(previousActiveStateIdentifier);
    setActiveStateIdentifier(authoritativeStateIdentifier);
    setActivePresentationEventIdentifier(authoritativeEventIdentifier);

    const departingVideoCleanupTimer = window.setTimeout(() => {
      setDepartingStateIdentifier(null);
    }, departingVideoCrossfadeDurationMilliseconds);

    return () => window.clearTimeout(departingVideoCleanupTimer);
  }, [authoritativeEventIdentifier, authoritativeStateIdentifier]);

  const activeStatePresentation = useMemo(
    () => getTaskFenceAgentStatePresentation(activeStateIdentifier),
    [activeStateIdentifier],
  );
  const departingStatePresentation = useMemo(
    () =>
      departingStateIdentifier === null
        ? null
        : getTaskFenceAgentStatePresentation(departingStateIdentifier),
    [departingStateIdentifier],
  );
  const nextLikelyStatePresentation = useMemo(
    () =>
      nextLikelyStateIdentifier === null
        ? null
        : getTaskFenceAgentStatePresentation(nextLikelyStateIdentifier),
    [nextLikelyStateIdentifier],
  );
  const activeVideoPlaybackFailed =
    videoPlaybackFailureStateIdentifiers.has(activeStateIdentifier);

  useEffect(() => {
    playbackStartedCallbackReference.current = onStatePlaybackStarted;
  }, [onStatePlaybackStarted]);

  useEffect(() => {
    playbackEndedCallbackReference.current = onStatePlaybackEnded;
  }, [onStatePlaybackEnded]);

  useEffect(() => {
    const staticPosterIsActive =
      userPrefersReducedMotion || activeVideoPlaybackFailed;
    if (!staticPosterIsActive) {
      return;
    }

    // If motion is reduced or media playback fails, the representative poster
    // becomes the active presentation. It receives the same one-time narration
    // as its video counterpart so the plain-language experience still works.
    reportAuthoritativePlaybackStarted(activeStateIdentifier);
  }, [
    activeStateIdentifier,
    activeVideoPlaybackFailed,
    activePresentationEventIdentifier,
    userPrefersReducedMotion,
  ]);

  useEffect(() => {
    const staticPosterIsActive =
      userPrefersReducedMotion || activeVideoPlaybackFailed;
    if (
      !staticPosterIsActive ||
      activeStatePresentation.shouldLoopWhileStateRemainsActive
    ) {
      return;
    }

    const staticStateCompletionTimer = window.setTimeout(() => {
      playbackEndedCallbackReference.current?.(activeStateIdentifier);
    }, staticPosterStatePresentationDurationMilliseconds);

    return () => window.clearTimeout(staticStateCompletionTimer);
  }, [
    activeStateIdentifier,
    activeStatePresentation.shouldLoopWhileStateRemainsActive,
    activeVideoPlaybackFailed,
    userPrefersReducedMotion,
  ]);

  useEffect(() => {
    if (
      userPrefersReducedMotion ||
      activeVideoPlaybackFailed
    ) {
      return;
    }

    const explicitPlaybackTimer = window.setTimeout(() => {
      const activeVideoElement = activeVideoElementReference.current;
      if (activeVideoElement === null || !activeVideoElement.paused) {
        return;
      }

      // Some browsers finish loading a cached video before React receives a
      // canplay event, while others load it but do not consistently honor the
      // declarative autoPlay attribute. This post-commit playback attempt
      // handles both cases. A rejected attempt activates the poster fallback.
      void activeVideoElement.play().catch(() => {
        recordVideoPlaybackFailure(activeStateIdentifier);
      });
    }, 0);

    return () => window.clearTimeout(explicitPlaybackTimer);
  }, [
    activeStateIdentifier,
    activeVideoPlaybackFailed,
    activePresentationEventIdentifier,
    userPrefersReducedMotion,
  ]);

  function recordVideoPlaybackFailure(
    failedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ): void {
    setVideoPlaybackFailureStateIdentifiers(
      (currentFailedStateIdentifiers) => {
        if (currentFailedStateIdentifiers.has(failedStateIdentifier)) {
          return currentFailedStateIdentifiers;
        }

        const nextFailedStateIdentifiers = new Set(
          currentFailedStateIdentifiers,
        );
        nextFailedStateIdentifiers.add(failedStateIdentifier);
        return nextFailedStateIdentifiers;
      },
    );
  }

  function reportAuthoritativePlaybackStarted(
    startedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ): void {
    const playbackKey =
      `${activePresentationEventIdentifier}:${startedStateIdentifier}`;
    if (lastReportedPlaybackKeyReference.current === playbackKey) {
      return;
    }

    lastReportedPlaybackKeyReference.current = playbackKey;
    playbackStartedCallbackReference.current?.(startedStateIdentifier);
  }

  function renderVideoOrPosterLayer(input: {
    statePresentation: ReturnType<
      typeof getTaskFenceAgentStatePresentation
    >;
    layerRole: "active" | "departing";
  }) {
    const { statePresentation, layerRole } = input;
    const videoPlaybackFailed = videoPlaybackFailureStateIdentifiers.has(
      statePresentation.authoritativeStateIdentifier,
    );
    const staticPosterShouldBeUsed =
      userPrefersReducedMotion || videoPlaybackFailed;
    const videoLayerPlaybackKey =
      layerRole === "active"
        ? `${statePresentation.authoritativeStateIdentifier}-${activePresentationEventIdentifier}-video`
        : `${statePresentation.authoritativeStateIdentifier}-departing-video`;

    if (staticPosterShouldBeUsed) {
      return (
        <div
          aria-hidden="true"
          className={`agent-state-poster-layer ${layerRole}`}
          key={`${statePresentation.authoritativeStateIdentifier}-${
            layerRole === "active"
              ? activePresentationEventIdentifier
              : "departing"
          }-poster`}
          style={{
            backgroundImage: `url("${statePresentation.representativePosterPublicUrl}")`,
          }}
        />
      );
    }

    return (
      <video
        aria-hidden="true"
        autoPlay
        className={`agent-state-video-layer ${layerRole}`}
        key={videoLayerPlaybackKey}
        loop={statePresentation.shouldLoopWhileStateRemainsActive}
        muted
        playsInline
        poster={statePresentation.representativePosterPublicUrl}
        preload={layerRole === "active" ? "auto" : "metadata"}
        ref={
          layerRole === "active" ? activeVideoElementReference : undefined
        }
        tabIndex={-1}
        onCanPlay={() => {
          if (layerRole === "active") {
            setActiveVideoIsReady(true);
          }
        }}
        onEnded={() => {
          if (layerRole === "active") {
            playbackEndedCallbackReference.current?.(
              statePresentation.authoritativeStateIdentifier,
            );
          }
        }}
        onPlay={() => {
          if (layerRole === "active") {
            reportAuthoritativePlaybackStarted(
              statePresentation.authoritativeStateIdentifier,
            );
          }
        }}
        onError={() =>
          recordVideoPlaybackFailure(
            statePresentation.authoritativeStateIdentifier,
          )
        }
      >
        <source
          src={statePresentation.vp9WebmPublicUrl}
          type="video/webm; codecs=vp9"
        />
        <source
          src={statePresentation.h264Mp4PublicUrl}
          type="video/mp4"
        />
      </video>
    );
  }

  const playbackStatus = userPrefersReducedMotion
    ? "STATIC POSTER · REDUCED MOTION"
    : activeVideoPlaybackFailed
      ? "STATIC POSTER · VIDEO FALLBACK"
      : activeVideoIsReady
        ? "STATE MEDIA READY"
        : "LOADING STATE MEDIA";

  return (
    <section
      aria-label={`${
        presentationMode === "activity"
          ? "Clara local Ai activity companion"
          : "Local Ai visualization"
      }: ${activeStatePresentation.displayTitle}`}
      className={`agent-state-stage ${presentationMode} ${activeStatePresentation.visualTone}`}
    >
      {nextLikelyStatePresentation !== null ? (
        <link
          rel="prefetch"
          href={nextLikelyStatePresentation.vp9WebmPublicUrl}
          type="video/webm"
        />
      ) : null}

      <div className="agent-state-stage-header">
        <div>
          <span className="agent-stage-live-mark" aria-hidden="true" />
          <span>
            {presentationMode === "activity"
              ? "CLARA · LIVE STATE"
              : "CLARA · LOCAL AGENT VISUALIZATION"}
          </span>
        </div>
        <span>
          STATE {String(activeStatePresentation.sequenceNumber).padStart(2, "0")}
          /31
        </span>
      </div>

      <div className="agent-state-media-viewport">
        <div className="agent-stage-ambient-grid" aria-hidden="true" />
        {departingStatePresentation === null
          ? null
          : renderVideoOrPosterLayer({
              statePresentation: departingStatePresentation,
              layerRole: "departing",
            })}
        {renderVideoOrPosterLayer({
          statePresentation: activeStatePresentation,
          layerRole: "active",
        })}

        <div className="agent-stage-corner top-left" aria-hidden="true" />
        <div className="agent-stage-corner top-right" aria-hidden="true" />
        <div className="agent-stage-corner bottom-left" aria-hidden="true" />
        <div className="agent-stage-corner bottom-right" aria-hidden="true" />

        <div className="agent-stage-state-copy" aria-live="polite">
          <span>AUTHORITATIVE STATE PROJECTION</span>
          <h2>{activeStatePresentation.displayTitle}</h2>
          <p>{activeStatePresentation.plainLanguagePurpose}</p>
        </div>

        <div className="agent-stage-event-source">
          <span>Source event</span>
          <strong>
            {authoritativeEventIdentifier.replaceAll("-", " ").toUpperCase()}
          </strong>
        </div>
      </div>

      <div className="agent-state-stage-footer">
        <span>VIDEO IS PRESENTATION · TASKFENCE EVENTS AND RECEIPTS ARE EVIDENCE</span>
        <span>{playbackStatus}</span>
      </div>
    </section>
  );
}
