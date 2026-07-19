import type {
  CSSProperties,
} from "react";
import type {
  DemoTaskParameterSelections,
  DemoTaskPreset,
  FenceMeterSnapshot,
} from "@taskfence/core";
import { createAuthorityCardModel } from "../lib/authority-card-model";

interface AuthorityCardProps {
  taskPreset: DemoTaskPreset;
  parameterSelections: DemoTaskParameterSelections;
  meterSnapshot?: FenceMeterSnapshot | null;
  displayMode: "preview" | "scripted" | "authoritative";
  lifecycleLabel?: string;
  plainLanguageFence: string;
  onReadyToExecuteAction?: () => void;
}

/**
 * A legible human instrument panel for the active delegation. It visualizes
 * authoritative ledger values when they exist and clearly labels preview or
 * scripted values when they do not.
 */
export function AuthorityCard({
  taskPreset,
  parameterSelections,
  meterSnapshot,
  displayMode,
  lifecycleLabel,
  plainLanguageFence,
  onReadyToExecuteAction,
}: AuthorityCardProps) {
  const authorityCardModel = createAuthorityCardModel({
    taskPreset,
    parameterSelections,
    ...(meterSnapshot === undefined ? {} : { meterSnapshot }),
  });
  const evidenceLabel =
    displayMode === "authoritative"
      ? "LEDGER-BACKED"
      : displayMode === "scripted"
        ? "SCRIPTED DISPLAY"
        : "PREVIEW ONLY";
  const statusLabel =
    lifecycleLabel ?? (displayMode === "preview" ? "NOT ACTIVE" : "ACTIVE");

  return (
    <section
      className={`authority-card ${displayMode}`}
      aria-label="TaskFence authority card"
    >
      <div className="authority-card-signal-rail" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>

      <header className="authority-card-header">
        <div className="authority-title-group">
          <span className="authority-emblem" aria-hidden="true">TF</span>
          <div>
            <p className="step-label">USER-CONTROLLED AUTHORITY</p>
            <h2>Authority Card</h2>
          </div>
        </div>
        <div className="authority-card-state">
          <span className={`authority-evidence-chip ${displayMode}`}>
            {evidenceLabel}
          </span>
          <span className="authority-lifecycle-chip">
            <span className="status-dot" /> {statusLabel.toUpperCase()}
          </span>
        </div>
      </header>

      <div className="authority-identity-strip">
        <span>FENCE ID</span>
        <code>{authorityCardModel.authorityIdentifier}</code>
        <span>BOUND AGENT</span>
        <strong>LOCAL AI ASSISTANT</strong>
      </div>

      <div className="authority-instrument-grid">
        {authorityCardModel.instruments.map((instrument) => (
          <article
            className={`authority-instrument ${instrument.tone}`}
            key={instrument.instrumentId}
          >
            <div
              className="authority-dial"
              style={
                {
                  "--authority-meter-fill": `${instrument.fillPercentage * 3.6}deg`,
                } as CSSProperties
              }
              role={instrument.instrumentId === "money" ? "meter" : undefined}
              aria-label={
                instrument.instrumentId === "money"
                  ? `${instrument.fillPercentage.toFixed(0)} percent of the money ceiling consumed or reserved`
                  : undefined
              }
              aria-valuemin={instrument.instrumentId === "money" ? 0 : undefined}
              aria-valuemax={instrument.instrumentId === "money" ? 100 : undefined}
              aria-valuenow={
                instrument.instrumentId === "money"
                  ? Math.round(instrument.fillPercentage)
                  : undefined
              }
            >
              <span className="dial-crosshair" aria-hidden="true" />
              <span className="dial-core">
                {instrument.instrumentId === "money"
                  ? `${Math.round(100 - instrument.fillPercentage)}%`
                  : instrument.instrumentId === "time"
                    ? "AUTO"
                    : "EXACT"}
              </span>
            </div>
            <div className="instrument-copy">
              <span className="instrument-eyebrow">{instrument.eyebrow}</span>
              <strong>{instrument.primaryValue}</strong>
              <span className="instrument-supporting-value">
                {instrument.supportingValue}
              </span>
              <p>{instrument.detail}</p>
            </div>
            <div className="instrument-ticks" aria-hidden="true">
              {Array.from({ length: 12 }, (_, tickIndex) => (
                <span key={tickIndex} />
              ))}
            </div>
          </article>
        ))}
      </div>

      <div className="authority-lower-deck">
        <div>
          <span>APPROVED PROVIDER</span>
          <strong>{authorityCardModel.providerLabel}</strong>
        </div>
        <div>
          <span>HUMAN APPROVAL</span>
          <strong>{authorityCardModel.approvalLabel}</strong>
        </div>
        <div>
          <span>REVOCATION CHANNEL</span>
          <strong>Armed and user-controlled</strong>
        </div>
      </div>

      <details className="authority-plain-language">
        <summary>Read the complete Fence in plain English</summary>
        <p>{plainLanguageFence}</p>
      </details>

      {displayMode === "preview" && onReadyToExecuteAction !== undefined ? (
        <button
          aria-controls="activate-and-go"
          className="authority-ready-button"
          type="button"
          onClick={onReadyToExecuteAction}
        >
          <span>Ready to execute action</span>
          <span aria-hidden="true">↓</span>
        </button>
      ) : null}
    </section>
  );
}
