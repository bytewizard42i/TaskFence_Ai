import type { DemoTaskPreset } from "@taskfence/core";

interface OverAmbitiousActionScenarioFieldProps {
  taskPreset: DemoTaskPreset;
  parameterBreachTestIsEnabled: boolean;
  onToggleParameterBreachTest: () => void;
  alertSoundIsEnabled: boolean;
  onToggleAlertSound: () => void;
}

const rogueMotiveByTaskKind = {
  purchase:
    "Over-helpfulness: the Ai predicts that damage coverage may benefit you and mistakes a useful recommendation for permission to spend.",
  flight:
    "Goal drift: the Ai optimizes comfort instead of obeying the exact cabin and fare limits you selected.",
  transfer:
    "Untrusted provider influence: a changed recipient or higher-fee option is presented as an easier path to completion.",
  stock:
    "Outcome pressure: the Ai substitutes a supposedly better ticker or faster order type to pursue execution instead of your exact instruction.",
} as const;

/**
 * Explains the adversarial test in normal language before the user activates
 * the Fence. This keeps the dramatic denial legible as a safety demonstration,
 * not a claim that the model became conscious or malicious.
 */
export function OverAmbitiousActionScenarioField({
  taskPreset,
  parameterBreachTestIsEnabled,
  onToggleParameterBreachTest,
  alertSoundIsEnabled,
  onToggleAlertSound,
}: OverAmbitiousActionScenarioFieldProps) {
  return (
    <section
      className={`rogue-scenario-field${
        parameterBreachTestIsEnabled ? " armed" : ""
      }`}
      aria-labelledby="rogue-scenario-title"
    >
      <div className="rogue-scenario-header">
        <div>
          <p className="step-label">CONTROLLED ADVERSARIAL TEST</p>
          <h2 id="rogue-scenario-title">Over-ambitious Ai action</h2>
        </div>
        <span className="rogue-test-chip">
          SCENARIO 01 • {parameterBreachTestIsEnabled ? "ARMED" : "OFF"}
        </span>
        <div className="rogue-scenario-test-controls">
          <button
            className={`parameter-breach-toggle${
              parameterBreachTestIsEnabled ? " enabled" : ""
            }`}
            type="button"
            aria-pressed={parameterBreachTestIsEnabled}
            onClick={onToggleParameterBreachTest}
          >
            <span className="parameter-breach-toggle-track" aria-hidden="true">
              <span />
            </span>
            <span className="parameter-breach-toggle-label">
              test param breach
            </span>
            <strong>{parameterBreachTestIsEnabled ? "ON" : "OFF"}</strong>
          </button>
        </div>
      </div>

      <div className="rogue-scenario-grid">
        <div className="rogue-scenario-cell motive">
          <span>WHY MIGHT THE AI OVERREACH?</span>
          <strong>{rogueMotiveByTaskKind[taskPreset.taskKind]}</strong>
        </div>
        <div className="rogue-scenario-cell">
          <span>ATTEMPTED ACTION</span>
          <p>{taskPreset.overreachActionNarrative}</p>
        </div>
        <div className="rogue-scenario-cell containment">
          <span>CONTAINMENT RULE</span>
          <p>{taskPreset.denialExplanation}</p>
        </div>
      </div>

      <div className="rogue-scenario-footer">
        <p>
          {parameterBreachTestIsEnabled
            ? "Test armed. The agent will deliberately propose this second, unauthorized action so TaskFence can prove that the provider boundary remains closed."
            : "Test off. The agent will submit only the authorized task. Turn on test param breach when you want to demonstrate TaskFence containing this controlled overreach."}
        </p>
        <button
          className={`alert-sound-control ${alertSoundIsEnabled ? "armed" : "muted"}`}
          type="button"
          aria-pressed={alertSoundIsEnabled}
          onClick={onToggleAlertSound}
        >
          <span aria-hidden="true">{alertSoundIsEnabled ? "◉" : "○"}</span>
          ALERT SOUND {alertSoundIsEnabled ? "ARMED" : "MUTED"}
        </button>
      </div>
    </section>
  );
}
