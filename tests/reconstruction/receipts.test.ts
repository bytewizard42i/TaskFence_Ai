import { describe, expect, test } from "bun:test";
import {
  calculateCanonicalSha256Hash,
  canonicalizeJson,
  createSignedTaskFenceReceipt,
  generateTaskFenceReceiptSigningKeyPair,
  verifySignedTaskFenceReceipt,
  verifySignedTaskFenceReceiptChain,
  type ReceiptWithoutHash,
  type SignedTaskFenceReceipt,
} from "@taskfence/core";

function createReceiptWithoutHash(input: {
  receiptId: string;
  actionId: string;
  previousReceiptHash?: string;
}): ReceiptWithoutHash {
  return {
    schemaVersion: "1.0",
    receiptId: input.receiptId,
    recordedAt: "2026-07-18T21:00:00.000Z",
    mode: "demoLand",
    simulated: true,
    providerEvidence: "simulated",
    fenceId: "fence-receipt-test",
    actionId: input.actionId,
    decision: {
      kind: "allow",
      reasonCode: "ALLOW_WITHIN_FENCE",
      humanReason: "The action stayed inside every active Fence boundary.",
    },
    cumulativeSpentAfterMinorUnits: "7900",
    actionCountAfter: 1,
    previousReceiptHash: input.previousReceiptHash,
  };
}

describe("TaskFence signed receipts", () => {
  test("canonicalizes object keys deterministically before hashing", async () => {
    const firstValue = { z: 3, nested: { beta: true, alpha: "one" }, a: 1 };
    const secondValue = { a: 1, nested: { alpha: "one", beta: true }, z: 3 };

    expect(canonicalizeJson(firstValue)).toBe(canonicalizeJson(secondValue));
    expect(await calculateCanonicalSha256Hash(firstValue)).toBe(
      await calculateCanonicalSha256Hash(secondValue),
    );
  });

  test("creates and verifies an Ed25519 signed receipt", async () => {
    const signingKeyPair = await generateTaskFenceReceiptSigningKeyPair(
      "demo-receipt-key-1",
    );
    const signedReceipt = await createSignedTaskFenceReceipt({
      receiptWithoutHash: createReceiptWithoutHash({
        receiptId: "receipt-1",
        actionId: "action-1",
      }),
      privateKey: signingKeyPair.privateKey,
      keyId: signingKeyPair.keyId,
    });

    const verificationDecision = await verifySignedTaskFenceReceipt({
      candidateSignedReceipt: signedReceipt,
      publicKey: signingKeyPair.publicKey,
    });

    expect(verificationDecision.valid).toBe(true);
    expect(signedReceipt.receipt.receiptHash).toStartWith("sha256:");
    expect(signedReceipt.signature.algorithm).toBe("EdDSA");
    expect(signedReceipt.signature.keyId).toBe("demo-receipt-key-1");
  });

  test("detects a changed decision after the receipt was signed", async () => {
    const signingKeyPair = await generateTaskFenceReceiptSigningKeyPair(
      "demo-receipt-key-2",
    );
    const signedReceipt = await createSignedTaskFenceReceipt({
      receiptWithoutHash: createReceiptWithoutHash({
        receiptId: "receipt-2",
        actionId: "action-2",
      }),
      privateKey: signingKeyPair.privateKey,
      keyId: signingKeyPair.keyId,
    });
    const tamperedReceipt: SignedTaskFenceReceipt = {
      ...signedReceipt,
      receipt: {
        ...signedReceipt.receipt,
        decision: {
          ...signedReceipt.receipt.decision,
          humanReason: "A maliciously changed explanation.",
        },
      },
    };

    const verificationDecision = await verifySignedTaskFenceReceipt({
      candidateSignedReceipt: tamperedReceipt,
      publicKey: signingKeyPair.publicKey,
    });

    expect(verificationDecision.valid).toBe(false);
  });

  test("verifies an ordered receipt chain and rejects a signed broken link", async () => {
    const signingKeyPair = await generateTaskFenceReceiptSigningKeyPair(
      "demo-receipt-key-chain",
    );
    const firstSignedReceipt = await createSignedTaskFenceReceipt({
      receiptWithoutHash: createReceiptWithoutHash({
        receiptId: "receipt-chain-1",
        actionId: "action-chain-1",
      }),
      privateKey: signingKeyPair.privateKey,
      keyId: signingKeyPair.keyId,
    });
    const secondSignedReceipt = await createSignedTaskFenceReceipt({
      receiptWithoutHash: createReceiptWithoutHash({
        receiptId: "receipt-chain-2",
        actionId: "action-chain-2",
        previousReceiptHash: firstSignedReceipt.receipt.receiptHash,
      }),
      privateKey: signingKeyPair.privateKey,
      keyId: signingKeyPair.keyId,
    });
    const verificationKeys = new Map([
      [signingKeyPair.keyId, signingKeyPair.publicKey],
    ]);

    const validChainDecision = await verifySignedTaskFenceReceiptChain({
      candidateSignedReceipts: [firstSignedReceipt, secondSignedReceipt],
      publicKeyByKeyId: verificationKeys,
    });
    expect(validChainDecision.valid).toBe(true);

    const brokenLinkReceipt = await createSignedTaskFenceReceipt({
      receiptWithoutHash: createReceiptWithoutHash({
        receiptId: "receipt-chain-broken",
        actionId: "action-chain-broken",
        previousReceiptHash: "sha256:not-the-previous-receipt",
      }),
      privateKey: signingKeyPair.privateKey,
      keyId: signingKeyPair.keyId,
    });
    const brokenChainDecision = await verifySignedTaskFenceReceiptChain({
      candidateSignedReceipts: [firstSignedReceipt, brokenLinkReceipt],
      publicKeyByKeyId: verificationKeys,
    });
    expect(brokenChainDecision.valid).toBe(false);
    if (!brokenChainDecision.valid) {
      expect(brokenChainDecision.reason).toContain("previous-hash");
    }
  });
});
