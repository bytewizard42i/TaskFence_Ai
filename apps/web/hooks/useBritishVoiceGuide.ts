"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  prepareTaskFenceNarrationForSpeech,
  TASKFENCE_VOICE_GUIDE_IS_ENABLED_BY_DEFAULT,
} from "../lib/taskfence-voice-guide-configuration";

const DEFAULT_HOVER_NARRATION_DELAY_MILLISECONDS = 700;
const BRITISH_ENGLISH_LANGUAGE_TAGS = ["en-gb", "en-uk"];
const PREFERRED_WOMANS_VOICE_NAME_PATTERN =
  /female|hazel|susan|sonia|libby|abbi|maisie|mia|serena|kate|fiona|samantha|zira|ava|aria|jenny|victoria|moira/i;
const TASKFENCE_SPEECH_RATE = 1.03;
const TASKFENCE_SPEECH_PITCH = 1.02;

interface SpeakImmediatelyOptions {
  allowWhenEnabling?: boolean;
  onNarrationSettled?: () => void;
}

function voiceUsesBritishEnglish(voice: SpeechSynthesisVoice): boolean {
  const normalizedLanguage = voice.lang.toLowerCase();
  return BRITISH_ENGLISH_LANGUAGE_TAGS.some((languageTag) =>
    normalizedLanguage.includes(languageTag),
  );
}

function selectPreferredBritishVoice(
  availableVoices: readonly SpeechSynthesisVoice[],
): SpeechSynthesisVoice | undefined {
  // Web Speech does not expose a standardized gender field. TaskFence
  // therefore uses the same browser-local strategy as AgenticDID, but prefers
  // known women's voice names. It selects a UK woman's voice first, then any
  // English woman's voice, and finally any UK voice the browser provides.
  const preferredUkWomansVoice = availableVoices.find(
    (voice) =>
      voiceUsesBritishEnglish(voice) &&
      PREFERRED_WOMANS_VOICE_NAME_PATTERN.test(voice.name),
  );
  const preferredEnglishWomansVoice = availableVoices.find(
    (voice) =>
      voice.lang.toLowerCase().startsWith("en") &&
      PREFERRED_WOMANS_VOICE_NAME_PATTERN.test(voice.name),
  );

  return (
    preferredUkWomansVoice ??
    preferredEnglishWomansVoice ??
    availableVoices.find(voiceUsesBritishEnglish)
  );
}

/**
 * TaskFence's hackathon voice layer intentionally uses browser speech
 * synthesis. No microphone audio, transcript, prompt, or API secret leaves the
 * device. The spoken content may still be the real OpenAI agent's verified
 * summary, but the voice rendering itself is labeled as a browser capability.
 */
export function useBritishVoiceGuide() {
  const [voiceGuideIsEnabled, setVoiceGuideIsEnabled] = useState(
    TASKFENCE_VOICE_GUIDE_IS_ENABLED_BY_DEFAULT,
  );
  const [speechSynthesisIsAvailable, setSpeechSynthesisIsAvailable] =
    useState(false);
  const [voiceGuideIsSpeaking, setVoiceGuideIsSpeaking] = useState(false);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string | null>(
    null,
  );
  const selectedVoiceReference = useRef<SpeechSynthesisVoice | undefined>(
    undefined,
  );
  const pendingNarrationTimerReference = useRef<number | null>(null);
  const activeImmediateNarrationSettlementReference = useRef<
    (() => void) | null
  >(null);
  const activeNarrationSourceReference = useRef<
    "direct" | "scheduled-hover" | null
  >(null);

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      return;
    }

    setSpeechSynthesisIsAvailable(true);

    const refreshAvailableVoices = () => {
      const preferredVoice = selectPreferredBritishVoice(
        window.speechSynthesis.getVoices(),
      );
      selectedVoiceReference.current = preferredVoice;
      setSelectedVoiceName(preferredVoice?.name ?? null);
    };

    refreshAvailableVoices();
    window.speechSynthesis.addEventListener(
      "voiceschanged",
      refreshAvailableVoices,
    );

    return () => {
      window.speechSynthesis.removeEventListener(
        "voiceschanged",
        refreshAvailableVoices,
      );
      window.speechSynthesis.cancel();
      if (pendingNarrationTimerReference.current !== null) {
        window.clearTimeout(pendingNarrationTimerReference.current);
      }
    };
  }, []);

  const cancelNarration = useCallback(() => {
    if (pendingNarrationTimerReference.current !== null) {
      window.clearTimeout(pendingNarrationTimerReference.current);
      pendingNarrationTimerReference.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    const settleInterruptedNarration =
      activeImmediateNarrationSettlementReference.current;
    activeImmediateNarrationSettlementReference.current = null;
    settleInterruptedNarration?.();
    activeNarrationSourceReference.current = null;
    setVoiceGuideIsSpeaking(false);
  }, []);

  const cancelScheduledNarration = useCallback(() => {
    if (pendingNarrationTimerReference.current !== null) {
      window.clearTimeout(pendingNarrationTimerReference.current);
      pendingNarrationTimerReference.current = null;
    }

    // Leaving a hover target should stop only narration that originated from
    // hovering. Direct narration, such as the explanation spoken after a user
    // deliberately selects a task, must be allowed to finish.
    if (
      activeNarrationSourceReference.current === "scheduled-hover" &&
      "speechSynthesis" in window
    ) {
      window.speechSynthesis.cancel();
      activeNarrationSourceReference.current = null;
      setVoiceGuideIsSpeaking(false);
    }
  }, []);

  const speakImmediately = useCallback(
    (text: string, options: SpeakImmediatelyOptions = {}) => {
      const speechReadyText = prepareTaskFenceNarrationForSpeech(text);
      if (
        speechReadyText.length === 0 ||
        !("speechSynthesis" in window) ||
        (!voiceGuideIsEnabled && !options.allowWhenEnabling)
      ) {
        return false;
      }

      if (pendingNarrationTimerReference.current !== null) {
        window.clearTimeout(pendingNarrationTimerReference.current);
        pendingNarrationTimerReference.current = null;
      }
      window.speechSynthesis.cancel();
      const settleInterruptedNarration =
        activeImmediateNarrationSettlementReference.current;
      activeImmediateNarrationSettlementReference.current = null;
      settleInterruptedNarration?.();
      activeNarrationSourceReference.current = "direct";
      const utterance = new SpeechSynthesisUtterance(speechReadyText);
      let narrationHasSettled = false;

      const settleThisNarration = () => {
        if (narrationHasSettled) {
          return;
        }

        narrationHasSettled = true;
        if (
          activeImmediateNarrationSettlementReference.current ===
          settleThisNarration
        ) {
          activeImmediateNarrationSettlementReference.current = null;
        }
        options.onNarrationSettled?.();
      };

      activeImmediateNarrationSettlementReference.current =
        settleThisNarration;
      utterance.lang = "en-GB";
      utterance.rate = TASKFENCE_SPEECH_RATE;
      utterance.pitch = TASKFENCE_SPEECH_PITCH;
      utterance.volume = 1;

      if (selectedVoiceReference.current !== undefined) {
        utterance.voice = selectedVoiceReference.current;
      }

      utterance.onstart = () => setVoiceGuideIsSpeaking(true);
      utterance.onend = () => {
        setVoiceGuideIsSpeaking(false);
        settleThisNarration();
      };
      utterance.onerror = () => {
        setVoiceGuideIsSpeaking(false);
        settleThisNarration();
      };
      window.speechSynthesis.speak(utterance);
      return true;
    },
    [voiceGuideIsEnabled],
  );

  const scheduleNarration = useCallback(
    (
      text: string,
      delayMilliseconds = DEFAULT_HOVER_NARRATION_DELAY_MILLISECONDS,
    ) => {
      if (!voiceGuideIsEnabled || !("speechSynthesis" in window)) {
        return;
      }

      if (pendingNarrationTimerReference.current !== null) {
        window.clearTimeout(pendingNarrationTimerReference.current);
      }

      pendingNarrationTimerReference.current = window.setTimeout(() => {
        pendingNarrationTimerReference.current = null;
        const speechReadyText = prepareTaskFenceNarrationForSpeech(text);
        if (speechReadyText.length === 0 || !("speechSynthesis" in window)) {
          return;
        }

        window.speechSynthesis.cancel();
        activeNarrationSourceReference.current = "scheduled-hover";
        const utterance = new SpeechSynthesisUtterance(speechReadyText);
        utterance.lang = "en-GB";
        utterance.rate = TASKFENCE_SPEECH_RATE;
        utterance.pitch = TASKFENCE_SPEECH_PITCH;
        utterance.volume = 1;

        if (selectedVoiceReference.current !== undefined) {
          utterance.voice = selectedVoiceReference.current;
        }

        utterance.onstart = () => setVoiceGuideIsSpeaking(true);
        utterance.onend = () => {
          activeNarrationSourceReference.current = null;
          setVoiceGuideIsSpeaking(false);
        };
        utterance.onerror = () => {
          activeNarrationSourceReference.current = null;
          setVoiceGuideIsSpeaking(false);
        };
        window.speechSynthesis.speak(utterance);
      }, delayMilliseconds);
    },
    [voiceGuideIsEnabled],
  );

  const queueNarration = useCallback(
    (text: string) => {
      const speechReadyText = prepareTaskFenceNarrationForSpeech(text);
      if (
        speechReadyText.length === 0 ||
        !voiceGuideIsEnabled ||
        !("speechSynthesis" in window)
      ) {
        return;
      }

      if (pendingNarrationTimerReference.current !== null) {
        window.clearTimeout(pendingNarrationTimerReference.current);
        pendingNarrationTimerReference.current = null;
      }

      /*
       * Unlike speakImmediately, this method does not cancel speech that is
       * already explaining the final timeline event. The browser queues this
       * outcome behind it, preserving the user's requested narration order.
       */
      const utterance = new SpeechSynthesisUtterance(speechReadyText);
      utterance.lang = "en-GB";
      utterance.rate = TASKFENCE_SPEECH_RATE;
      utterance.pitch = TASKFENCE_SPEECH_PITCH;
      utterance.volume = 1;

      if (selectedVoiceReference.current !== undefined) {
        utterance.voice = selectedVoiceReference.current;
      }

      utterance.onstart = () => {
        activeNarrationSourceReference.current = "direct";
        setVoiceGuideIsSpeaking(true);
      };
      utterance.onend = () => {
        activeNarrationSourceReference.current = null;
        setVoiceGuideIsSpeaking(false);
      };
      utterance.onerror = () => {
        activeNarrationSourceReference.current = null;
        setVoiceGuideIsSpeaking(false);
      };
      window.speechSynthesis.speak(utterance);
    },
    [voiceGuideIsEnabled],
  );

  const toggleVoiceGuide = useCallback(() => {
    if (!speechSynthesisIsAvailable) {
      return;
    }

    if (voiceGuideIsEnabled) {
      cancelNarration();
      setVoiceGuideIsEnabled(false);
      return;
    }

    setVoiceGuideIsEnabled(true);
    speakImmediately(
      "TaskFence Ai voice enabled. You remain in control of every action.",
      { allowWhenEnabling: true },
    );
  }, [
    cancelNarration,
    speakImmediately,
    speechSynthesisIsAvailable,
    voiceGuideIsEnabled,
  ]);

  return {
    voiceGuideIsEnabled,
    voiceGuideIsSpeaking,
    speechSynthesisIsAvailable,
    selectedVoiceName,
    speakImmediately,
    queueNarration,
    scheduleNarration,
    cancelScheduledNarration,
    cancelNarration,
    toggleVoiceGuide,
  };
}
