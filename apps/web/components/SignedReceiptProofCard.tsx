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

  async function copySanitizedReceipt(): Promise<void> {
    try {
      await navigator.clipboard.writeText(proofModel.sanitizedReceiptJson);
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
          <small>{receiptWasVerified ? "VERIFIED" : "FAILED"}</small>
        </div>
        <div>
          <p className="step-label">CRYPTOGRAPHIC EVIDENCE, NOT PRESENTATION VIDEO</p>
          <h2 id="signed-receipt-proof-title">Signed TaskFence proof receipt</h2>
          <p>
            This artifact records what TaskFence authorized, what actually ran,
            what was blocked, and which signature verified the claim.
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
          <span>Denied-action proof</span>
          <strong>{proofModel.denialProofLabel}</strong>
          <p>{proofModel.denialProofDetail}</p>
        </div>
        <div>
          <span>Public signature</span>
          <strong>{proofModel.signatureLabel}</strong>
        </div>
      </div>

      <div className="receipt-hash-band">
        <span>CANONICAL SHA-256 RECEIPT HASH</span>
        <code title={proofModel.receiptHash}>
          {proofModel.shortenedReceiptHash}
        </code>
      </div>

      <details className="safe-receipt-evidence-view">
        <summary>Expand safe evidence view</summary>
        <p>
          This view contains the signed receipt, public signature, and reduced
          denial proof. It contains no credential or raw provider result.
        </p>
        <pre>{proofModel.sanitizedReceiptJson}</pre>
      </details>

      <div className="receipt-proof-actions">
        <span>Receipt ID: {proofModel.receiptIdentifier}</span>
        <button type="button" onClick={copySanitizedReceipt}>
          {copyState === "copied"
            ? "Sanitized receipt copied"
            : copyState === "failed"
              ? "Copy failed, use evidence view"
              : "Copy sanitized receipt"}
        </button>
      </div>
    </section>
  );
}
