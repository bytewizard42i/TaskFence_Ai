"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { TaskFenceAgentVideoStateIdentifier } from "../lib/taskfence-agent-state-presentation";
import { TaskFenceAgentStage } from "./TaskFenceAgentStage";

interface MovableClaraCompanionProps {
  agentStageStateIdentifier: TaskFenceAgentVideoStateIdentifier;
  agentStageAuthoritativeEventIdentifier: string;
  onAgentStagePlaybackStarted: (
    startedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ) => void;
  onAgentStagePlaybackEnded: (
    completedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ) => void;
}

interface ClaraCompanionPosition {
  left: number;
  top: number;
}

interface ClaraCompanionSize {
  height: number;
  width: number;
}

interface ActiveClaraCompanionDrag {
  pointerIdentifier: number;
  pointerOffsetFromLeft: number;
  pointerOffsetFromTop: number;
}

interface ActiveClaraCompanionResize {
  initialHeight: number;
  initialPointerX: number;
  initialPointerY: number;
  initialWidth: number;
  pointerIdentifier: number;
}

const popoutViewportMarginPixels = 12;
const minimumPopoutHeightPixels = 245;
const minimumPopoutWidthPixels = 240;

function clampCoordinate(
  candidateCoordinate: number,
  minimumCoordinate: number,
  maximumCoordinate: number,
): number {
  return Math.min(
    Math.max(candidateCoordinate, minimumCoordinate),
    maximumCoordinate,
  );
}

/**
 * A presentation-only live companion for the observer screen. Dragging,
 * minimizing, or resetting this window changes no TaskFence authority and
 * never influences the authoritative event that selects Clara's visible state.
 */
export function MovableClaraCompanion({
  agentStageStateIdentifier,
  agentStageAuthoritativeEventIdentifier,
  onAgentStagePlaybackStarted,
  onAgentStagePlaybackEnded,
}: MovableClaraCompanionProps) {
  const popoutContainerReference = useRef<HTMLElement | null>(null);
  const activeDragReference = useRef<ActiveClaraCompanionDrag | null>(null);
  const activeResizeReference =
    useRef<ActiveClaraCompanionResize | null>(null);
  const [customPosition, setCustomPosition] =
    useState<ClaraCompanionPosition | null>(null);
  const [customSize, setCustomSize] = useState<ClaraCompanionSize | null>(null);
  const [companionIsMinimized, setCompanionIsMinimized] = useState(false);

  function keepPositionInsideViewport(
    requestedLeft: number,
    requestedTop: number,
  ): ClaraCompanionPosition {
    const popoutContainer = popoutContainerReference.current;
    const popoutWidth = popoutContainer?.offsetWidth ?? 320;
    const popoutHeight = popoutContainer?.offsetHeight ?? 260;
    const maximumLeft = Math.max(
      popoutViewportMarginPixels,
      window.innerWidth - popoutWidth - popoutViewportMarginPixels,
    );
    const maximumTop = Math.max(
      popoutViewportMarginPixels,
      window.innerHeight - popoutHeight - popoutViewportMarginPixels,
    );

    return {
      left: clampCoordinate(
        requestedLeft,
        popoutViewportMarginPixels,
        maximumLeft,
      ),
      top: clampCoordinate(
        requestedTop,
        popoutViewportMarginPixels,
        maximumTop,
      ),
    };
  }

  useEffect(() => {
    function keepCustomPositionVisibleAfterResize(): void {
      setCustomPosition((currentPosition) =>
        currentPosition === null
          ? null
          : keepPositionInsideViewport(
              currentPosition.left,
              currentPosition.top,
            ),
      );
    }

    const resizeAdjustmentFrame = window.requestAnimationFrame(
      keepCustomPositionVisibleAfterResize,
    );
    window.addEventListener("resize", keepCustomPositionVisibleAfterResize);

    return () => {
      window.cancelAnimationFrame(resizeAdjustmentFrame);
      window.removeEventListener(
        "resize",
        keepCustomPositionVisibleAfterResize,
      );
    };
  }, [companionIsMinimized]);

  function beginDraggingCompanion(
    pointerEvent: ReactPointerEvent<HTMLDivElement>,
  ): void {
    const pointerStartedOnButton =
      pointerEvent.target instanceof Element &&
      pointerEvent.target.closest("button") !== null;
    if (pointerEvent.button !== 0 || pointerStartedOnButton) {
      return;
    }

    const popoutContainer = popoutContainerReference.current;
    if (popoutContainer === null) {
      return;
    }

    const currentBounds = popoutContainer.getBoundingClientRect();
    activeDragReference.current = {
      pointerIdentifier: pointerEvent.pointerId,
      pointerOffsetFromLeft: pointerEvent.clientX - currentBounds.left,
      pointerOffsetFromTop: pointerEvent.clientY - currentBounds.top,
    };
    pointerEvent.currentTarget.setPointerCapture(pointerEvent.pointerId);
  }

  function moveCompanion(
    pointerEvent: ReactPointerEvent<HTMLDivElement>,
  ): void {
    const activeDrag = activeDragReference.current;
    if (
      activeDrag === null ||
      activeDrag.pointerIdentifier !== pointerEvent.pointerId
    ) {
      return;
    }

    setCustomPosition(
      keepPositionInsideViewport(
        pointerEvent.clientX - activeDrag.pointerOffsetFromLeft,
        pointerEvent.clientY - activeDrag.pointerOffsetFromTop,
      ),
    );
  }

  function finishDraggingCompanion(
    pointerEvent: ReactPointerEvent<HTMLDivElement>,
  ): void {
    if (
      activeDragReference.current?.pointerIdentifier !== pointerEvent.pointerId
    ) {
      return;
    }

    activeDragReference.current = null;
    if (pointerEvent.currentTarget.hasPointerCapture(pointerEvent.pointerId)) {
      pointerEvent.currentTarget.releasePointerCapture(pointerEvent.pointerId);
    }
  }

  function beginResizingCompanion(
    pointerEvent: ReactPointerEvent<HTMLButtonElement>,
  ): void {
    if (pointerEvent.button !== 0 || companionIsMinimized) {
      return;
    }

    const popoutContainer = popoutContainerReference.current;
    if (popoutContainer === null) {
      return;
    }

    const currentBounds = popoutContainer.getBoundingClientRect();
    activeResizeReference.current = {
      initialHeight: currentBounds.height,
      initialPointerX: pointerEvent.clientX,
      initialPointerY: pointerEvent.clientY,
      initialWidth: currentBounds.width,
      pointerIdentifier: pointerEvent.pointerId,
    };
    pointerEvent.currentTarget.setPointerCapture(pointerEvent.pointerId);
  }

  function moveResizeHandle(
    pointerEvent: ReactPointerEvent<HTMLButtonElement>,
  ): void {
    const activeResize = activeResizeReference.current;
    const popoutContainer = popoutContainerReference.current;
    if (
      activeResize === null ||
      popoutContainer === null ||
      activeResize.pointerIdentifier !== pointerEvent.pointerId
    ) {
      return;
    }

    const currentBounds = popoutContainer.getBoundingClientRect();
    const maximumWidth = Math.max(
      minimumPopoutWidthPixels,
      window.innerWidth - currentBounds.left - popoutViewportMarginPixels,
    );
    const maximumHeight = Math.max(
      minimumPopoutHeightPixels,
      window.innerHeight - currentBounds.top - popoutViewportMarginPixels,
    );

    setCustomSize({
      height: clampCoordinate(
        activeResize.initialHeight +
          pointerEvent.clientY -
          activeResize.initialPointerY,
        minimumPopoutHeightPixels,
        maximumHeight,
      ),
      width: clampCoordinate(
        activeResize.initialWidth +
          pointerEvent.clientX -
          activeResize.initialPointerX,
        minimumPopoutWidthPixels,
        maximumWidth,
      ),
    });
  }

  function finishResizingCompanion(
    pointerEvent: ReactPointerEvent<HTMLButtonElement>,
  ): void {
    if (
      activeResizeReference.current?.pointerIdentifier !==
      pointerEvent.pointerId
    ) {
      return;
    }

    activeResizeReference.current = null;
    if (pointerEvent.currentTarget.hasPointerCapture(pointerEvent.pointerId)) {
      pointerEvent.currentTarget.releasePointerCapture(pointerEvent.pointerId);
    }
  }

  function resizeCompanionWithKeyboard(
    keyboardEvent: ReactKeyboardEvent<HTMLButtonElement>,
  ): void {
    const popoutContainer = popoutContainerReference.current;
    if (popoutContainer === null || companionIsMinimized) {
      return;
    }

    const keyboardResizeIncrementPixels = keyboardEvent.shiftKey ? 32 : 16;
    const currentBounds = popoutContainer.getBoundingClientRect();
    const requestedWidth =
      currentBounds.width +
      (keyboardEvent.key === "ArrowRight"
        ? keyboardResizeIncrementPixels
        : keyboardEvent.key === "ArrowLeft"
          ? -keyboardResizeIncrementPixels
          : 0);
    const requestedHeight =
      currentBounds.height +
      (keyboardEvent.key === "ArrowDown"
        ? keyboardResizeIncrementPixels
        : keyboardEvent.key === "ArrowUp"
          ? -keyboardResizeIncrementPixels
          : 0);

    if (!keyboardEvent.key.startsWith("Arrow")) {
      return;
    }

    keyboardEvent.preventDefault();
    setCustomSize({
      height: clampCoordinate(
        requestedHeight,
        minimumPopoutHeightPixels,
        window.innerHeight - currentBounds.top - popoutViewportMarginPixels,
      ),
      width: clampCoordinate(
        requestedWidth,
        minimumPopoutWidthPixels,
        window.innerWidth - currentBounds.left - popoutViewportMarginPixels,
      ),
    });
  }

  const companionWindowStyles: CSSProperties = {
    ...(customPosition === null
      ? {}
      : {
          left: customPosition.left,
          right: "auto",
          top: customPosition.top,
        }),
    ...(customSize === null || companionIsMinimized
      ? {}
      : {
          height: customSize.height,
          width: customSize.width,
        }),
  };

  return (
    <aside
      aria-label="Movable live Clara companion"
      className={`clara-companion-popout${
        companionIsMinimized ? " minimized" : ""
      }`}
      ref={popoutContainerReference}
      style={companionWindowStyles}
    >
      <div
        className="clara-popout-toolbar"
        onPointerCancel={finishDraggingCompanion}
        onPointerDown={beginDraggingCompanion}
        onPointerMove={moveCompanion}
        onPointerUp={finishDraggingCompanion}
      >
        <div className="clara-popout-title">
          <span className="status-dot" aria-hidden="true" />
          <span>CLARA · LIVE COMPANION</span>
        </div>
        <div className="clara-popout-controls">
          <button
            aria-label="Reset Clara companion to the upper-right corner"
            disabled={customPosition === null && customSize === null}
            title="Reset window"
            type="button"
            onClick={() => {
              setCustomPosition(null);
              setCustomSize(null);
            }}
          >
            ↗
          </button>
          <button
            aria-controls="clara-live-companion-content"
            aria-expanded={!companionIsMinimized}
            aria-label={
              companionIsMinimized
                ? "Restore Clara companion"
                : "Minimize Clara companion"
            }
            title={companionIsMinimized ? "Restore" : "Minimize"}
            type="button"
            onClick={() => setCompanionIsMinimized((isMinimized) => !isMinimized)}
          >
            {companionIsMinimized ? "□" : "−"}
          </button>
        </div>
      </div>

      {companionIsMinimized ? null : (
        <div id="clara-live-companion-content">
          <TaskFenceAgentStage
            authoritativeStateIdentifier={agentStageStateIdentifier}
            authoritativeEventIdentifier={
              agentStageAuthoritativeEventIdentifier
            }
            nextLikelyStateIdentifier={null}
            presentationMode="activity"
            onStatePlaybackStarted={onAgentStagePlaybackStarted}
            onStatePlaybackEnded={onAgentStagePlaybackEnded}
          />
        </div>
      )}

      {companionIsMinimized ? null : (
        <button
          aria-label="Resize Clara companion. Drag, or use the arrow keys."
          className="clara-popout-resize-handle"
          title="Drag to resize"
          type="button"
          onKeyDown={resizeCompanionWithKeyboard}
          onPointerCancel={finishResizingCompanion}
          onPointerDown={beginResizingCompanion}
          onPointerMove={moveResizeHandle}
          onPointerUp={finishResizingCompanion}
        />
      )}
    </aside>
  );
}
