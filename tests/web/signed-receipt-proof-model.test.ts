import { describe, expect, test } from "bun:test";
import {
  signedTaskFenceReceiptSchema,
  type Decision,
} from "@taskfence/core";
import { createSignedReceiptProofModel } from "../../apps/web/lib/signed-receipt-proof-model";

const signedReceipt = signedTaskFenceReceiptSchema.parse({
  receipt: {
    schemaVersion: "1.0",
    receiptId: "receipt-proof-test",
    recordedAt: "2026-07-19T19:10:00.000Z",
    mode: "demoLand",
    simulated: false,
    providerEvidence: "sandbox",
    fenceId: "fence-proof-test",
    actionId: "action-proof-test",
    decision: {
      kind: "allow",
      reasonCode: "ALLOW_WITHIN_FENCE",
      humanReason: "Every enforced boundary passed.",
    },
    cumulativeSpentAfterMinorUnits: "7900",
    actionCountAfter: 1,
    receiptHash: "a".repeat(64),
  },
  signature: {
    algorithm: "EdDSA",
    keyId: "taskfence-receipt-key-test",
    compactJws: `header.${"payload".repeat(4)}.signature`,
  },
});

const deniedOverreachDecision: Decision = {
  kind: "deny",
  reasonCode: "DENY_SCOPE_OUTSIDE_FENCE",
  humanReason: "The protection plan was outside the active Fence.",
};

describe("TaskFence signed receipt proof model", () => {
  test("shows consumed and remaining authority with a proved denied provider call", () => {
    const proofModel = createSignedReceiptProofModel({
      signedReceipt,
      receiptWasVerified: true,
      maximumAuthorityMinorUnits: "10000",
      overreachDecision: deniedOverreachDecision,
      deniedActionReachedProvider: false,
    });

    expect(proofModel).toMatchObject({
      fenceIdentifier: "fence-proof-test",
      decisionLabel: "ALLOW",
      providerTruthLabel: "SANDBOX",
      consumedAmountLabel: "$79.00",
      remainingAuthorityLabel: "$21.00",
      denialProofLabel: "BLOCKED BEFORE PROVIDER",
      verificationLabel: "ED25519 SIGNATURE VERIFIED",
    });
  });

  test("copies only the reduced receipt, public signature, and denial evidence", () => {
    const proofModel = createSignedReceiptProofModel({
      signedReceipt,
      receiptWasVerified: true,
      maximumAuthorityMinorUnits: "10000",
      overreachDecision: deniedOverreachDecision,
      deniedActionReachedProvider: false,
    });

    const copiedEvidence = JSON.parse(proofModel.sanitizedReceiptJson);
    expect(copiedEvidence.verification).toMatchObject({
      verified: true,
      algorithm: "EdDSA",
    });
    expect(copiedEvidence.denialProof).toMatchObject({
      controlledOverreachWasProved: true,
      providerWasCalledForDeniedAction: false,
    });
    expect(proofModel.sanitizedReceiptJson).not.toContain("internalToken");
    expect(proofModel.sanitizedReceiptJson).not.toContain("providerResult");
    expect(proofModel.sanitizedReceiptJson).not.toContain("OPENAI_API_KEY");
  });
});
