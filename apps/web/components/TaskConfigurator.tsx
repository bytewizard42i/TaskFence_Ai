import type {
  DemoTaskParameterSelections,
  DemoTaskPreset,
} from "@taskfence/core";
import Image from "next/image";
import { buildPlainLanguageFencePreview } from "../lib/demo-ui";
import type { TaskFenceAgentVideoStateIdentifier } from "../lib/taskfence-agent-state-presentation";
import { AuthorityCard } from "./AuthorityCard";
import { OverAmbitiousActionScenarioField } from "./RogueScenarioField";
import { TaskFenceAgentStage } from "./TaskFenceAgentStage";
import { TurnstileChallenge } from "./TurnstileChallenge";

const taskThumbnailPathByPresetId: Readonly<Record<string, string>> = {
  "buy-an-item": "/task-thumbnails/buy-an-item.png",
  "book-a-flight": "/task-thumbnails/book-a-flight.png",
  "transfer-money": "/task-thumbnails/transfer-money.png",
  "buy-a-stock": "/task-thumbnails/buy-a-stock.png",
};

interface TaskConfiguratorProps {
  taskPresets: DemoTaskPreset[];
  selectedTaskPreset: DemoTaskPreset;
  parameterSelections: DemoTaskParameterSelections;
  onTaskPresetChange: (presetId: string) => void;
  onParameterChange: (parameterId: string, value: string) => void;
  onStart: () => void | Promise<void>;
  isStarting: boolean;
  voiceGuideIsEnabled: boolean;
  onNarrationSchedule: (text: string, delayMilliseconds?: number) => void;
  onNarrationCancel: () => void;
  parameterBreachTestIsEnabled: boolean;
  onToggleParameterBreachTest: () => void;
  alertSoundIsEnabled: boolean;
  onToggleAlertSound: () => void;
  agentStageStateIdentifier: TaskFenceAgentVideoStateIdentifier;
  agentStageNextLikelyStateIdentifier: TaskFenceAgentVideoStateIdentifier | null;
  agentStageAuthoritativeEventIdentifier: string;
  onAgentStagePlaybackStarted: (
    startedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ) => void;
  onAgentStagePlaybackEnded: (
    completedStateIdentifier: TaskFenceAgentVideoStateIdentifier,
  ) => void;
  onClaraVisualizationFirstHover: () => void;
  turnstileSiteKey: string | null;
  turnstileToken: string | null;
  turnstileResetSequence: number;
  onTurnstileTokenChange: (token: string | null) => void;
}

export function TaskConfigurator({
  taskPresets,
  selectedTaskPreset,
  parameterSelections,
  onTaskPresetChange,
  onParameterChange,
  onStart,
  isStarting,
  voiceGuideIsEnabled,
  onNarrationSchedule,
  onNarrationCancel,
  parameterBreachTestIsEnabled,
  onToggleParameterBreachTest,
  alertSoundIsEnabled,
  onToggleAlertSound,
  agentStageStateIdentifier,
  agentStageNextLikelyStateIdentifier,
  agentStageAuthoritativeEventIdentifier,
  onAgentStagePlaybackStarted,
  onAgentStagePlaybackEnded,
  onClaraVisualizationFirstHover,
  turnstileSiteKey,
  turnstileToken,
  turnstileResetSequence,
  onTurnstileTokenChange,
}: TaskConfiguratorProps) {
  const fencePreview = buildPlainLanguageFencePreview(
    selectedTaskPreset,
    parameterSelections,
  );

  function scrollToActivationControl(): void {
    const activationControl = document.getElementById("activate-and-go");
    if (!(activationControl instanceof HTMLButtonElement)) {
      return;
    }

    // The Authority Card remains the user's review checkpoint. This control
    // moves the user to the separate execution boundary without activating the
    // Fence or granting the local agent any authority by itself.
    activationControl.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <main className="configurator-shell">
      <section className="configuration-intro">
        <div className="configuration-intro-copy">
          <p className="hero-kicker">User Controlled Agentic Autonomy</p>
          <h1>
            Give your local Ai agent a task.
            <span>You choose the limits.</span>
          </h1>
          <p className="hero-tagline">Help, Always Within Bounds</p>
          <p className="lede">
            Pick a consequential task (aka, an intent), set every permitted
            parameter, then watch TaskFence Ai allow useful work while
            preventing overreach before execution.
          </p>
        </div>
        <div className="product-boundary-note">
          <span className="boundary-icon" aria-hidden="true">LOCAL</span>
          <div>
            <p className="product-boundary-statement">
              TaskFence Ai works independently as a standalone protocol or can
              be coupled with other products like AgenticDID to add an identity
              verifier.
            </p>
          </div>
        </div>

        <div
          className="configuration-agent-stage-hover-target"
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") {
              onClaraVisualizationFirstHover();
            }
          }}
        >
          <TaskFenceAgentStage
            authoritativeStateIdentifier={agentStageStateIdentifier}
            authoritativeEventIdentifier={agentStageAuthoritativeEventIdentifier}
            nextLikelyStateIdentifier={agentStageNextLikelyStateIdentifier}
            presentationMode="configuration"
            onStatePlaybackStarted={onAgentStagePlaybackStarted}
            onStatePlaybackEnded={onAgentStagePlaybackEnded}
          />
        </div>
      </section>

      <section
        className="configuration-panel"
        aria-label="TaskFence configuration steps"
      >
        <section
          className="configuration-step-boundary step-one-boundary"
          aria-labelledby="task-picker-heading"
        >
          <div className="configuration-instruction-banner" role="note">
            <span aria-hidden="true">STEP 01</span>
            <p>Choose a task below, then move to Step 2.</p>
          </div>

          <div className="section-heading">
            <div>
              <h2 id="task-picker-heading">Choose a task</h2>
            </div>
            <span className="truth-chip simulated">SIMULATED PROVIDERS</span>
          </div>

          <div
            className="task-thumbnail-grid"
            aria-label="Prescribed task gallery"
          >
            {taskPresets.map((taskPreset, taskPresetIndex) => {
              const thumbnailPath =
                taskThumbnailPathByPresetId[taskPreset.presetId];
              const taskIsSelected =
                taskPreset.presetId === selectedTaskPreset.presetId;

              if (thumbnailPath === undefined) {
                return null;
              }

              return (
                <button
                  className={`task-thumbnail-card${taskIsSelected ? " selected" : ""}`}
                  type="button"
                  key={taskPreset.presetId}
                  aria-pressed={taskIsSelected}
                  onClick={() => onTaskPresetChange(taskPreset.presetId)}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") {
                      onNarrationSchedule(
                        `${taskPreset.name}. ${taskPreset.menuDescription}`,
                      );
                    }
                  }}
                  onPointerLeave={onNarrationCancel}
                >
                  <span className="task-thumbnail-image">
                    <Image
                      src={thumbnailPath}
                      alt={`${taskPreset.name} with TaskFence-controlled Ai autonomy`}
                      fill
                      priority={taskPresetIndex === 0}
                      sizes="(max-width: 640px) 42vw, (max-width: 1100px) 30vw, 260px"
                    />
                    <span className="task-thumbnail-shield" aria-hidden="true">
                      TF
                    </span>
                  </span>
                  <span className="task-thumbnail-copy">
                    <strong>{taskPreset.name}</strong>
                    <small>{taskPreset.taskKind.toUpperCase()} FENCE</small>
                  </span>
                </button>
              );
            })}
          </div>

          <label className="large-task-select">
            <span>This is the task currently selected:</span>
            <select
              value={selectedTaskPreset.presetId}
              onChange={(event) => onTaskPresetChange(event.target.value)}
            >
              {taskPresets.map((taskPreset) => (
                <option key={taskPreset.presetId} value={taskPreset.presetId}>
                  {taskPreset.name}
                </option>
              ))}
            </select>
            <small>{selectedTaskPreset.menuDescription}</small>
          </label>
        </section>

        <section
          className="configuration-step-boundary step-two-boundary"
          aria-labelledby="boundary-picker-heading"
        >
          <div
            className="configuration-instruction-banner step-two"
            role="note"
          >
            <span aria-hidden="true">STEP 02</span>
            <p>
              Select your boundaries, then review your Authority Card for
              correctness.
            </p>
          </div>

          <div className="section-heading parameter-heading">
            <div>
              <h2 id="boundary-picker-heading">Set exact boundaries</h2>
            </div>
            <span className="parameter-count">
              {selectedTaskPreset.parameters.length} controls
            </span>
          </div>

          <div className="parameter-grid">
            {selectedTaskPreset.parameters.map((parameter) => {
              const selectedOption = parameter.options.find(
                (option) =>
                  option.value ===
                  (parameterSelections[parameter.parameterId] ??
                    parameter.defaultValue),
              );
              const narrationText =
                `${parameter.label}. ${parameter.helpText} ` +
                `Current selection: ${selectedOption?.label ?? "not selected"}.`;

              return (
                <label
                  className="parameter-control"
                  key={parameter.parameterId}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") {
                      onNarrationSchedule(narrationText);
                    }
                  }}
                  onPointerLeave={onNarrationCancel}
                >
                  <span>{parameter.label}</span>
                  <select
                    value={
                      parameterSelections[parameter.parameterId] ??
                      parameter.defaultValue
                    }
                    onChange={(event) =>
                      onParameterChange(
                        parameter.parameterId,
                        event.target.value,
                      )
                    }
                  >
                    {parameter.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <small>{parameter.helpText}</small>
                  {voiceGuideIsEnabled ? (
                    <span className="hover-voice-hint" aria-hidden="true">
                      HOVER VOICE
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>

          <AuthorityCard
            taskPreset={selectedTaskPreset}
            parameterSelections={parameterSelections}
            displayMode="preview"
            plainLanguageFence={fencePreview}
            onReadyToExecuteAction={scrollToActivationControl}
          />

          <OverAmbitiousActionScenarioField
            taskPreset={selectedTaskPreset}
            parameterBreachTestIsEnabled={parameterBreachTestIsEnabled}
            onToggleParameterBreachTest={onToggleParameterBreachTest}
            alertSoundIsEnabled={alertSoundIsEnabled}
            onToggleAlertSound={onToggleAlertSound}
          />

          <TurnstileChallenge
            siteKey={turnstileSiteKey}
            resetSequence={turnstileResetSequence}
            onTokenChange={onTurnstileTokenChange}
          />

          <button
            className="go-button"
            id="activate-and-go"
            type="button"
            onClick={onStart}
            disabled={
              isStarting ||
              (turnstileSiteKey !== null && turnstileToken === null)
            }
          >
            <span>
              {isStarting
                ? "Contacting local broker…"
                : turnstileSiteKey !== null && turnstileToken === null
                  ? "Complete Browser Check"
                  : "Activate and Go"}
            </span>
          </button>
        </section>
      </section>
    </main>
  );
}
