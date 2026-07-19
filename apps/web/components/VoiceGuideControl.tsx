interface VoiceGuideControlProps {
  isAvailable: boolean;
  isEnabled: boolean;
  isSpeaking: boolean;
  selectedVoiceName: string | null;
  onToggle: () => void;
}

export function VoiceGuideControl({
  isAvailable,
  isEnabled,
  isSpeaking,
  selectedVoiceName,
  onToggle,
}: VoiceGuideControlProps) {
  const statusLabel = !isAvailable
    ? "VOICE UNAVAILABLE"
    : isSpeaking
      ? "SPEAKING"
      : isEnabled
        ? "Ai VOICE ON"
        : "Ai VOICE OFF";
  const voiceActivityGlyph = !isAvailable
    ? "--"
    : isSpeaking
      ? "))))"
      : isEnabled
        ? ")))"
        : "))";
  const compactStatusLabel = !isAvailable
    ? "WAIT"
    : isSpeaking
      ? "TALK"
      : isEnabled
        ? "ON"
        : "OFF";
  const interactionLabel = !isAvailable
    ? "TaskFence Ai voice is unavailable in this browser"
    : isEnabled
      ? "TaskFence Ai voice is on. Press to mute it."
      : "TaskFence Ai voice is off. Press to enable it.";

  return (
    <button
      className={`voice-guide-control${isEnabled ? " enabled" : ""}${isSpeaking ? " speaking" : ""}`}
      type="button"
      onClick={onToggle}
      disabled={!isAvailable}
      aria-pressed={isEnabled}
      aria-label={interactionLabel}
      title={
        selectedVoiceName === null
          ? interactionLabel
          : `Browser voice: ${selectedVoiceName}`
      }
    >
      <span className="voice-guide-icon" aria-hidden="true">
        {voiceActivityGlyph}
      </span>
      <span className="voice-guide-status-label">{statusLabel}</span>
      <span className="voice-guide-compact-status-label" aria-hidden="true">
        {compactStatusLabel}
      </span>
    </button>
  );
}
