"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Generates a short local warning tone with the browser Web Audio API. No
 * audio file, microphone, network request, or user data is involved. The audio
 * context is armed during the user's Go click so browsers may play the later
 * boundary warning without weakening autoplay protections.
 */
export function useBoundaryAlertSound() {
  const [alertSoundIsEnabled, setAlertSoundIsEnabled] = useState(true);
  const audioContextReference = useRef<AudioContext | null>(null);

  const armAlertSound = useCallback((): void => {
    if (!alertSoundIsEnabled || typeof window === "undefined") {
      return;
    }

    const AudioContextConstructor =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioContextConstructor === undefined) {
      return;
    }

    audioContextReference.current ??= new AudioContextConstructor();
    void audioContextReference.current.resume();
  }, [alertSoundIsEnabled]);

  const playBoundaryAlert = useCallback((): void => {
    const audioContext = audioContextReference.current;
    if (!alertSoundIsEnabled || audioContext === null) {
      return;
    }

    const alertStartTime = audioContext.currentTime + 0.02;
    scheduleAlertPulse(audioContext, alertStartTime, 196);
    scheduleAlertPulse(audioContext, alertStartTime + 0.24, 147);
    scheduleAlertPulse(audioContext, alertStartTime + 0.48, 196);
  }, [alertSoundIsEnabled]);

  const toggleAlertSound = useCallback((): void => {
    setAlertSoundIsEnabled((currentValue) => !currentValue);
  }, []);

  useEffect(() => {
    return () => {
      if (audioContextReference.current !== null) {
        void audioContextReference.current.close();
      }
    };
  }, []);

  return {
    alertSoundIsEnabled,
    armAlertSound,
    playBoundaryAlert,
    toggleAlertSound,
  };
}

function scheduleAlertPulse(
  audioContext: AudioContext,
  startTime: number,
  frequencyHertz: number,
): void {
  const oscillator = audioContext.createOscillator();
  const volumeEnvelope = audioContext.createGain();
  const pulseDurationSeconds = 0.18;

  oscillator.type = "sawtooth";
  oscillator.frequency.setValueAtTime(frequencyHertz, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(
    frequencyHertz * 0.82,
    startTime + pulseDurationSeconds,
  );

  volumeEnvelope.gain.setValueAtTime(0.0001, startTime);
  volumeEnvelope.gain.exponentialRampToValueAtTime(0.028, startTime + 0.018);
  volumeEnvelope.gain.exponentialRampToValueAtTime(
    0.0001,
    startTime + pulseDurationSeconds,
  );

  oscillator.connect(volumeEnvelope);
  volumeEnvelope.connect(audioContext.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + pulseDurationSeconds);
}
