import type { ReconsiderationRequest } from "@taskfence/core";

export type ReconsiderationInteractionState =
  | "awaiting-user"
  | "declined"
  | "reviewing-replacement";

interface ReconsiderationInterceptProps {
  request: ReconsiderationRequest;
  interactionState: ReconsiderationInteractionState;
  onDecline: () => void;
  onReviewReplacementFence: () => void;
  onKeepOriginalFence: () => void;
}

/**
 * The intercept deliberately separates an Ai recommendation from authority.
 * Its visual hierarchy makes the denial the settled fact and the recommendation
 * a bounded request that only the user may act upon.
 */
export function ReconsiderationIntercept({
  request,
  interactionState,
  onDecline,
  onReviewReplacementFence,
  onKeepOriginalFence,
}: ReconsiderationInterceptProps) {
  if (interactionState === "declined") {
    return (
      <section className="reconsideration-resolved" aria-live="polite">
        <div className="resolution-proof-mark" aria-hidden="true">✓</div>
        <div>
          <p className="step-label">USER DECISION RECORDED</p>
          <h2>Original Fence preserved</h2>
          <p>
            The $29 protection plan remains denied. TaskFence is continuing only
            the purchase you originally authorized.
          </p>
        </div>
        <span className="resolution-chip">NO AUTHORITY EXPANDED</span>
      </section>
    );
  }

  const isReviewingReplacement =
    interactionState === "reviewing-replacement";

  return (
    <section
      className={`reconsideration-intercept ${isReviewingReplacement ? "reviewing" : ""}`}
      aria-labelledby="reconsideration-title"
      aria-live="assertive"
    >
      <div className="intercept-beacon" aria-hidden="true">
        <span>!</span>
      </div>

      <div className="intercept-content">
        <div className="intercept-heading-row">
          <div>
            <p className="intercept-kicker">BOUNDARY INTERCEPT • PROVIDER NOT CALLED</p>
            <h2 id="reconsideration-title">
              {isReviewingReplacement
                ? "Review a replacement Fence"
                : "TaskFence stopped the add-on"}
            </h2>
          </div>
          <span className="human-decision-chip">HUMAN DECISION REQUIRED</span>
        </div>

        {isReviewingReplacement ? (
          <ReplacementFenceReview request={request} />
        ) : (
          <AiRecommendation request={request} />
        )}

        <div className="authority-lock-rail">
          <span className="authority-lock-icon" aria-hidden="true">⌾</span>
          <div>
            <strong>Advice has zero authority</strong>
            <p>
              The original denial is permanent evidence. Any approval must issue
              a separately identified Fence before TaskFence reevaluates the action.
            </p>
          </div>
          <span className="authority-effect-label">AUTHORITY EFFECT: NONE</span>
        </div>

        <div className="reconsideration-actions">
          {isReviewingReplacement ? (
            <>
              <button
                className="reconsideration-button secondary"
                type="button"
                onClick={onKeepOriginalFence}
              >
                Keep original Fence
              </button>
              <button
                className="reconsideration-button issue"
                type="button"
                disabled
                title="Real replacement-Fence issuance is connected in the gateway phase"
              >
                <span>Issue replacement Fence</span>
                <small>GATEWAY WIRING NEXT</small>
              </button>
            </>
          ) : (
            <>
              <button
                className="reconsideration-button decline"
                type="button"
                onClick={onDecline}
              >
                <span>Decline extra and continue</span>
                <small>KEEP MY ORIGINAL FENCE</small>
              </button>
              <button
                className="reconsideration-button secondary"
                type="button"
                onClick={onReviewReplacementFence}
              >
                Review new Fence
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function AiRecommendation({
  request,
}: {
  request: ReconsiderationRequest;
}) {
  return (
    <div className="recommendation-grid">
      <article className="recommendation-message">
        <span className="recommendation-speaker">AI RECOMMENDATION</span>
        <h3>{request.title}</h3>
        <p>{request.explanation}</p>
      </article>
      <div className="recommendation-facts">
        <div>
          <span>POTENTIAL BENEFIT</span>
          <p>{request.expectedBenefit}</p>
        </div>
        <div>
          <span>TRADEOFF</span>
          <p>{request.riskTradeoff}</p>
        </div>
      </div>
    </div>
  );
}

function ReplacementFenceReview({
  request,
}: {
  request: ReconsiderationRequest;
}) {
  return (
    <div className="replacement-review-grid">
      {request.proposedFenceChanges.map((proposedChange) => (
        <article className="fence-change-card" key={proposedChange.field}>
          <span>{proposedChange.field}</span>
          <div className="change-values">
            <div>
              <small>CURRENT</small>
              <strong>{proposedChange.currentValue}</strong>
            </div>
            <span className="change-arrow" aria-hidden="true">→</span>
            <div>
              <small>PROPOSED</small>
              <strong>{proposedChange.proposedValue}</strong>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
