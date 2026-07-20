import {
  illustrativeOperatorEmailAlert,
  operatorEmailAlertTriggerLabels,
} from "../lib/operator-alert-presentation";

const signedDeliveryStages = [
  ["01", "Publish", "The broker emits a reduced security or traffic event."],
  ["02", "Persist", "The durable SQLite outbox preserves delivery responsibility."],
  ["03", "Verify", "n8n checks the HMAC signature and approved disclosure shape."],
  ["04", "Email", "Gmail sends the plain-English and technical operator record."],
] as const;

export function OperatorNotificationCenter() {
  return (
    <section
      className="operator-notification-center"
      aria-labelledby="operator-notification-title"
    >
      <header className="operator-notification-header">
        <div>
          <p className="operator-notification-eyebrow">
            PUB-SUB OPERATOR NOTIFICATIONS
          </p>
          <h2 id="operator-notification-title">
            When TaskFence emails the operator
          </h2>
          <p>
            Enforcement acts first. Email explains the event afterward without
            exposing prompts, credentials, visitor addresses, or provider data.
          </p>
        </div>
        <div className="operator-notification-armed-status">
          <span aria-hidden="true" />
          <div>
            <small>PRIVATE NOTIFICATION PATH</small>
            <strong>MONITORING ARMED</strong>
          </div>
        </div>
      </header>

      <div className="operator-notification-delivery-rail" aria-label="Signed alert delivery path">
        {signedDeliveryStages.map(([stageNumber, stageTitle, stageDescription]) => (
          <div className="operator-notification-delivery-stage" key={stageNumber}>
            <span>{stageNumber}</span>
            <strong>{stageTitle}</strong>
            <p>{stageDescription}</p>
          </div>
        ))}
      </div>

      <div className="operator-notification-content-grid">
        <article className="operator-notification-readout">
          <div className="operator-notification-readout-heading">
            <div>
              <span>EMAIL ALERT READOUT</span>
              <strong>Verified audience milestone</strong>
            </div>
            <span className="operator-notification-example-pill">EXAMPLE</span>
          </div>

          <p className="operator-notification-truth-label">
            {illustrativeOperatorEmailAlert.truthLabel}
          </p>

          <div className="operator-notification-plain-language">
            <span>PLAIN ENGLISH</span>
            <p>{illustrativeOperatorEmailAlert.plainEnglish}</p>
          </div>

          <div className="operator-notification-recommended-action">
            <span>RECOMMENDED ACTION</span>
            <p>{illustrativeOperatorEmailAlert.recommendedAction}</p>
          </div>

          <div className="operator-notification-technical-record">
            <span>TECHNICAL RECORD</span>
            <dl>
              {illustrativeOperatorEmailAlert.technicalRecord.map(
                ([recordLabel, recordValue]) => (
                  <div key={recordLabel}>
                    <dt>{recordLabel}</dt>
                    <dd>{recordValue}</dd>
                  </div>
                ),
              )}
            </dl>
          </div>
        </article>

        <aside className="operator-notification-trigger-panel">
          <span className="operator-notification-panel-label">
            WHAT CAUSES AN EMAIL?
          </span>
          <ul>
            {operatorEmailAlertTriggerLabels.map((triggerLabel) => (
              <li key={triggerLabel}>
                <span aria-hidden="true">+</span>
                {triggerLabel}
              </li>
            ))}
          </ul>
          <div className="operator-notification-safety-note">
            <strong>Email is not the enforcement mechanism.</strong>
            <p>
              TaskFence can deny an action or open its circuit even if email,
              n8n, DNS, or the wider internet is unavailable.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
