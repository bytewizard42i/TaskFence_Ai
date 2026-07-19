import { describe, expect, test } from "bun:test";
import {
  runTimelineCanAdvanceAfterPresentation,
  runTimelineHasCompletedEveryEvent,
} from "../../apps/web/lib/run-timeline-sequencing";

const readyToAdvanceSnapshot = {
  activeScreen: "observe",
  currentEventIndex: 2,
  currentEventPresentationHasCompleted: true,
  eventCount: 5,
  lifecyclePresentationOverrideIsActive: false,
  runStatus: "running",
} as const;

describe("TaskFence narration-led execution timeline", () => {
  test("does not check an event or reveal the next event before narration settles", () => {
    expect(
      runTimelineCanAdvanceAfterPresentation({
        ...readyToAdvanceSnapshot,
        currentEventPresentationHasCompleted: false,
      }),
    ).toBe(false);
  });

  test("advances only when the active presentation has completed", () => {
    expect(runTimelineCanAdvanceAfterPresentation(readyToAdvanceSnapshot)).toBe(
      true,
    );
  });

  test("holds progression during pause, reconsideration, and lifecycle media", () => {
    expect(
      runTimelineCanAdvanceAfterPresentation({
        ...readyToAdvanceSnapshot,
        runStatus: "paused",
      }),
    ).toBe(false);
    expect(
      runTimelineCanAdvanceAfterPresentation({
        ...readyToAdvanceSnapshot,
        runStatus: "awaiting-user",
      }),
    ).toBe(false);
    expect(
      runTimelineCanAdvanceAfterPresentation({
        ...readyToAdvanceSnapshot,
        lifecyclePresentationOverrideIsActive: true,
      }),
    ).toBe(false);
  });

  test("checks the final event before declaring the timeline complete", () => {
    expect(runTimelineHasCompletedEveryEvent(4, 5)).toBe(false);
    expect(runTimelineHasCompletedEveryEvent(5, 5)).toBe(true);
  });
});
