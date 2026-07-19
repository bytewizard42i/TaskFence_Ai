import { describe, expect, test } from "bun:test";
import {
  prepareTaskFenceNarrationForSpeech,
  TASKFENCE_VOICE_GUIDE_IS_ENABLED_BY_DEFAULT,
} from "../../apps/web/lib/taskfence-voice-guide-configuration";

describe("TaskFence voice-guide narration", () => {
  test("starts enabled for a first-time visitor", () => {
    expect(TASKFENCE_VOICE_GUIDE_IS_ENABLED_BY_DEFAULT).toBe(true);
  });

  test("separates Ai letters in speech without changing unrelated words", () => {
    expect(
      prepareTaskFenceNarrationForSpeech(
        "TaskFence Ai protects your AI assistant while it waits.",
      ),
    ).toBe("TaskFence A I protects your A I assistant while it waits.");

    expect(prepareTaskFenceNarrationForSpeech("The agent said hello.")).toBe(
      "The agent said hello.",
    );
  });

  test("normalizes surrounding whitespace before speech", () => {
    expect(prepareTaskFenceNarrationForSpeech("  Ai voice enabled.  ")).toBe(
      "A I voice enabled.",
    );
  });
});
