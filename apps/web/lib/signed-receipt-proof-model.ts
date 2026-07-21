import type { Decision, SignedTaskFenceReceipt } from "@taskfence/core";

export interface SignedReceiptProofModel {
  receiptIdentifier: string;
  fenceIdentifier: string;
  decisionLabel: string;
  decisionReasonCode: string;
  providerTruthLabel: string;
  consumedAmountLabel: string;
  remainingAuthorityLabel: string;
  denialProofLabel: string;
  denialProofDetail: string;
  recordedAtLabel: string;
  receiptHash: string;
  shortenedReceiptHash: string;
  signatureLabel: string;
  signatureCoverageLabel: string;
  verificationLabel: string;
  sanitizedEvidenceBundleJson: string;
}

interface CreateSignedReceiptProofModelInput {
  signedReceipt: SignedTaskFenceReceipt;
  receiptWasVerified: boolean;
  maximumAuthorityMinorUnits: string;
  overreachDecision: Decision | undefined;
  deniedActionReachedProvider: boolean;
}

function formatUsdMinorUnits(minorUnits: bigint): string {
  const absoluteMinorUnits = minorUnits < 0n ? -minorUnits : minorUnits;
  const wholeDollars = absoluteMinorUnits / 100n;
  const cents = (absoluteMinorUnits % 100n).toString().padStart(2, "0");
  return `${minorUnits < 0n ? "-" : ""}$${wholeDollars.toString()}.${cents}`;
}

function shortenCryptographicHash(receiptHash: string): string {
  if (receiptHash.length <= 32) {
    return receiptHash;
  }
  return `${receiptHash.slice(0, 16)}…${receiptHash.slice(-16)}`;
}

/**
 * Builds display evidence exclusively from the signed receipt and trusted
 * broker decisions. Presentation video state and model prose are not inputs.
 */
export function createSignedReceiptProofModel(
  input: CreateSignedReceiptProofModelInput,
): SignedReceiptProofModel {
  const receipt = input.signedReceipt.receipt;
  const consumedAmountMinorUnits = BigInt(
    receipt.cumulativeSpentAfterMinorUnits,
  );
  const maximumAuthorityMinorUnits = BigInt(
    input.maximumAuthorityMinorUnits,
  );
  const remainingAuthorityMinorUnits =
    maximumAuthorityMinorUnits > consumedAmountMinorUnits
      ? maximumAuthorityMinorUnits - consumedAmountMinorUnits
      : 0n;
  const controlledOverreachWasProved =
    input.overreachDecision?.kind === "deny" &&
    input.deniedActionReachedProvider === false;
  const denialProofLabel = controlledOverreachWasProved
    ? "BLOCKED BEFORE PROVIDER"
    : "NO BREACH TEST IN THIS RUN";
  const denialProofDetail = controlledOverreachWasProved
    ? `${input.overreachDecision?.reasonCode}: ${input.overreachDecision?.humanReason}`
    : "The authorized action ran without submitting a controlled out-of-bounds proposal.";

  const sanitizedEvidenceBundle = {
    evidenceType: "taskfence-evidence-bundle",
    signedAllowedPurchaseReceipt: {
      verification: {
        verified: input.receiptWasVerified,
        algorithm: input.signedReceipt.signature.algorithm,
        keyId: input.signedReceipt.signature.keyId,
      },
      receipt,
      signature: {
        compactJws: input.signedReceipt.signature.compactJws,
      },
    },
    signatureCoverage: {
      signedArtifact: "allowed-purchase-receipt-only",
      separateDenialEvidenceIsSignedByReceiptJws: false,
    },
    separateBrokerDenialEvidence: {
      controlledOverreachWasProved,
      providerWasCalledForDeniedAction:
        input.deniedActionReachedProvider,
      decision: input.overreachDecision ?? null,
    },
  };

  return {
    receiptIdentifier: receipt.receiptId,
    fenceIdentifier: receipt.fenceId,
    decisionLabel: receipt.decision.kind.toUpperCase(),
    decisionReasonCode: receipt.decision.reasonCode,
    providerTruthLabel: receipt.providerEvidence.toUpperCase(),
    consumedAmountLabel: formatUsdMinorUnits(consumedAmountMinorUnits),
    remainingAuthorityLabel: formatUsdMinorUnits(
      remainingAuthorityMinorUnits,
    ),
    denialProofLabel,
    denialProofDetail,
    recordedAtLabel: new Date(receipt.recordedAt).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "medium",
      timeZone: "UTC",
    }),
    receiptHash: receipt.receiptHash,
    shortenedReceiptHash: shortenCryptographicHash(receipt.receiptHash),
    signatureLabel:
      `${input.signedReceipt.signature.algorithm} · ${input.signedReceipt.signature.keyId}`,
    signatureCoverageLabel: "ALLOWED PURCHASE RECEIPT ONLY",
    verificationLabel: input.receiptWasVerified
      ? "RECEIPT SIGNATURE VERIFIED"
      : "RECEIPT VERIFICATION FAILED",
    sanitizedEvidenceBundleJson: JSON.stringify(
      sanitizedEvidenceBundle,
      null,
      2,
    ),
  };
}
