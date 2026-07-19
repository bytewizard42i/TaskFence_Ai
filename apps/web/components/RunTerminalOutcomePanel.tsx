import type { RunTerminalOutcome } from "../lib/run-terminal-outcome";

interface RunTerminalOutcomePanelProps {
  outcome: RunTerminalOutcome;
}

/**
 * The protocol timeline is intentionally detailed, but this terminal panel is
 * deliberately impossible to misread. It states the user-facing result and
 * repeats the verified reason without requiring protocol knowledge.
 */
export function RunTerminalOutcomePanel({
  outcome,
}: RunTerminalOutcomePanelProps) {
  const outcomeWasSuccessful = outcome.outcomeKind === "success";

  return (
    <section
      className={`run-terminal-outcome ${outcome.outcomeKind}`}
      aria-live="assertive"
      role={outcomeWasSuccessful ? "status" : "alert"}
    >
      <div className="run-terminal-outcome-symbol" aria-hidden="true">
        {outcomeWasSuccessful ? "✓" : "!"}
      </div>
      <div className="run-terminal-outcome-copy">
        <span className="run-terminal-outcome-label">
          {outcome.statusLabel}
        </span>
        <h3>{outcome.title}</h3>
        <p className="run-terminal-outcome-explanation">
          {outcome.explanation}
        </p>
        <p className="run-terminal-outcome-commentary">
          <span>AI COMMENTARY</span>
          {outcome.aiCommentary}
        </p>
      </div>
    </section>
  );
}
