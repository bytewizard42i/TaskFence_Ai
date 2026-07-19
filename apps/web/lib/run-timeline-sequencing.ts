export interface RunTimelineSequencingSnapshot {
  activeScreen: "configure" | "observe";
  currentEventIndex: number;
  currentEventPresentationHasCompleted: boolean;
  eventCount: number;
  lifecyclePresentationOverrideIsActive: boolean;
  runStatus:
    | "running"
    | "paused"
    | "awaiting-user"
    | "complete"
    | "revoked"
    | "denied"
    | "failed";
}

/**
 * The execution timeline advances only after the active event's presentation
 * has completed. With the Ai voice enabled, that completion signal comes from
 * the browser utterance's `onend` event. Video completion and a bounded timer
 * are accessibility fallbacks for muted or unavailable browser speech.
 */
export function runTimelineCanAdvanceAfterPresentation(
  snapshot: RunTimelineSequencingSnapshot,
): boolean {
  return (
    snapshot.activeScreen === "observe" &&
    snapshot.runStatus === "running" &&
    !snapshot.lifecyclePresentationOverrideIsActive &&
    snapshot.currentEventPresentationHasCompleted &&
    snapshot.currentEventIndex < snapshot.eventCount
  );
}

export function runTimelineHasCompletedEveryEvent(
  currentEventIndex: number,
  eventCount: number,
): boolean {
  return eventCount > 0 && currentEventIndex >= eventCount;
}
