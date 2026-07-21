"use client";

import { useState } from "react";
import type { SignedReceiptProofModel } from "../lib/signed-receipt-proof-model";

interface SignedReceiptProofCardProps {
  proofModel: SignedReceiptProofModel;
  receiptWasVerified: boolean;
}

type CopyState = "idle" | "copied" | "failed";

export function SignedReceiptProofCard({
  proofModel,
  receiptWasVerified,
}: SignedReceiptProofCardProps) {
  const [copyState, setCopyState] = useState<CopyState>("idle");

  async function copyReducedEvidenceBundle(): Promise<void> {
    try {
      await navigator.clipboard.writeText(
        proofModel.sanitizedEvidenceBundleJson,
      );
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <section
      className={`signed-receipt-proof-card${
        receiptWasVerified ? " verified" : " verification-failed"
      }`}
      aria-labelledby="signed-receipt-proof-title"
    >
      <div className="receipt-proof-heading">
        <div className="receipt-proof-seal" aria-hidden="true">
          <span>{receiptWasVerified ? "✓" : "!"}</span>
          <small>
            {receiptWasVerified ? "RECEIPT VERIFIED" : "RECEIPT FAILED"}
          </small>
        </div>
        <div>
          <p className="step-label">
            SIGNED RECEIPT + SEPARATE BROKER EVIDENCE
          </p>
          <h2 id="signed-receipt-proof-title">TaskFence evidence bundle</h2>
          <p>
            A signed minimal receipt records the allowed purchase. Separate
            broker evidence records the denied branch and confirms that branch
            did not reach the provider.
          </p>
        </div>
        <span className="receipt-verification-chip">
          {proofModel.verificationLabel}
        </span>
      </div>

      <div className="receipt-proof-grid">
        <div>
          <span>Fence ID</span>
          <strong>{proofModel.fenceIdentifier}</strong>
        </div>
        <div>
          <span>Decision</span>
          <strong className="receipt-allow-value">
            {proofModel.decisionLabel} · {proofModel.decisionReasonCode}
          </strong>
        </div>
        <div>
          <span>Provider truth label</span>
          <strong>{proofModel.providerTruthLabel}</strong>
        </div>
        <div>
          <span>Recorded at, UTC</span>
          <strong>{proofModel.recordedAtLabel}</strong>
        </div>
        <div>
          <span>Authority consumed</span>
          <strong>{proofModel.consumedAmountLabel}</strong>
        </div>
        <div>
          <span>Money authority remaining</span>
          <strong>{proofModel.remainingAuthorityLabel}</strong>
        </div>
        <div className="receipt-denial-proof">
          <span>Separate broker denial evidence</span>
          <strong>{proofModel.denialProofLabel}</strong>
          <p>{proofModel.denialProofDetail}</p>
        </div>
        <div>
          <span>Allowed-purchase receipt signature</span>
          <strong>{proofModel.signatureLabel}</strong>
          <p>{proofModel.signatureCoverageLabel}</p>
        </div>
      </div>

      <div className="receipt-hash-band">
        <span>CANONICAL SHA-256 HASH OF THE SIGNED RECEIPT</span>
        <code title={proofModel.receiptHash}>
          {proofModel.shortenedReceiptHash}
        </code>
      </div>

      <details className="safe-receipt-evidence-view">
        <summary>Expand reduced evidence bundle</summary>
        <p>
          The receipt JWS covers only the allowed-purchase receipt. The reduced
          denial record is separate broker evidence. This bundle contains no
          credential or raw provider result.
        </p>
        <pre>{proofModel.sanitizedEvidenceBundleJson}</pre>
      </details>

      <div className="receipt-proof-actions">
        <span>Signed receipt ID: {proofModel.receiptIdentifier}</span>
        <button type="button" onClick={copyReducedEvidenceBundle}>
          {copyState === "copied"
            ? "Reduced evidence bundle copied"
            : copyState === "failed"
              ? "Copy failed, use evidence view"
              : "Copy reduced evidence bundle"}
        </button>
      </div>
    </section>
  );
}
