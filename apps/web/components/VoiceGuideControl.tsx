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
        : "Ai VOICE";

  return (
    <button
      className={`voice-guide-control${isEnabled ? " enabled" : ""}${isSpeaking ? " speaking" : ""}`}
      type="button"
      onClick={onToggle}
      disabled={!isAvailable}
      aria-pressed={isEnabled}
      title={
        selectedVoiceName === null
          ? "Enable the preferred TaskFence Ai voice available in this browser"
          : `Browser voice: ${selectedVoiceName}`
      }
    >
      <span className="voice-guide-icon" aria-hidden="true">
        {isSpeaking ? ")))" : "))"}
      </span>
      <span>{statusLabel}</span>
    </button>
  );
}
