/**
 * TaskFence begins with narration enabled so a first-time visitor receives the
 * guided demonstration without needing to discover a separate voice control.
 * The header control still lets the visitor mute narration at any time.
 */
export const TASKFENCE_VOICE_GUIDE_IS_ENABLED_BY_DEFAULT = true;

/**
 * Browser speech engines do not pronounce the product spelling "Ai"
 * consistently. This speech-only transformation separates the two letters so
 * the selected voice says "A I" clearly. Visible interface copy remains "Ai".
 */
export function prepareTaskFenceNarrationForSpeech(
  narrationText: string,
): string {
  return narrationText.trim().replace(/\bai\b/gi, "A I");
}
