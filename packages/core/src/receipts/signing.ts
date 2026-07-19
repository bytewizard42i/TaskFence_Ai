import { CompactSign, compactVerify, generateKeyPair } from "jose";
import { receiptSchema } from "../schema";
import { canonicalizeJson } from "./canonical-json";
import { calculateCanonicalSha256Hash } from "./hash";
import {
  receiptVerificationDecisionSchema,
  receiptWithoutHashSchema,
  signedTaskFenceReceiptSchema,
  type ReceiptVerificationDecision,
  type SignedTaskFenceReceipt,
} from "./schema";

const TASKFENCE_RECEIPT_JWS_TYPE = "taskfence-receipt+jws";

export interface TaskFenceReceiptSigningKeyPair {
  keyId: string;
  privateKey: CryptoKey;
  publicKey: CryptoKey;
}

export async function generateTaskFenceReceiptSigningKeyPair(
  keyId: string,
): Promise<TaskFenceReceiptSigningKeyPair> {
  if (keyId.trim().length === 0) {
    throw new Error("A stable receipt signing key identifier is required.");
  }

  const generatedKeyPair = await generateKeyPair("EdDSA", {
    crv: "Ed25519",
    extractable: true,
  });
  return { keyId, ...generatedKeyPair };
}

export async function createSignedTaskFenceReceipt(input: {
  receiptWithoutHash: unknown;
  privateKey: CryptoKey;
  keyId: string;
}): Promise<SignedTaskFenceReceipt> {
  const validatedReceiptWithoutHash = receiptWithoutHashSchema.parse(
    input.receiptWithoutHash,
  );
  const receiptHash = await calculateCanonicalSha256Hash(
    validatedReceiptWithoutHash,
  );
  const receipt = receiptSchema.parse({
    ...validatedReceiptWithoutHash,
    receiptHash,
  });
  const canonicalReceiptBytes = new TextEncoder().encode(
    canonicalizeJson(receipt),
  );
  const compactJws = await new CompactSign(canonicalReceiptBytes)
    .setProtectedHeader({
      alg: "EdDSA",
      kid: input.keyId,
      typ: TASKFENCE_RECEIPT_JWS_TYPE,
    })
    .sign(input.privateKey);

  return signedTaskFenceReceiptSchema.parse({
    receipt,
    signature: {
      algorithm: "EdDSA",
      keyId: input.keyId,
      compactJws,
    },
  });
}

export async function verifySignedTaskFenceReceipt(input: {
  candidateSignedReceipt: unknown;
  publicKey: CryptoKey;
}): Promise<ReceiptVerificationDecision> {
  const parsedSignedReceipt = signedTaskFenceReceiptSchema.safeParse(
    input.candidateSignedReceipt,
  );
  if (!parsedSignedReceipt.success) {
    return receiptVerificationDecisionSchema.parse({
      valid: false,
      reason: "The signed receipt failed TaskFence schema validation.",
    });
  }

  const signedReceipt = parsedSignedReceipt.data;

  try {
    const verificationResult = await compactVerify(
      signedReceipt.signature.compactJws,
      input.publicKey,
      { algorithms: ["EdDSA"] },
    );
    if (
      verificationResult.protectedHeader.kid !== signedReceipt.signature.keyId ||
      verificationResult.protectedHeader.typ !== TASKFENCE_RECEIPT_JWS_TYPE
    ) {
      return receiptVerificationDecisionSchema.parse({
        valid: false,
        reason: "The receipt signature header does not match its key or protocol type.",
      });
    }

    const signedCanonicalReceipt = new TextDecoder().decode(
      verificationResult.payload,
    );
    if (signedCanonicalReceipt !== canonicalizeJson(signedReceipt.receipt)) {
      return receiptVerificationDecisionSchema.parse({
        valid: false,
        reason: "The signed payload does not match the presented receipt.",
      });
    }

    const { receiptHash, ...receiptWithoutHash } = signedReceipt.receipt;
    const expectedReceiptHash = await calculateCanonicalSha256Hash(
      receiptWithoutHash,
    );
    if (receiptHash !== expectedReceiptHash) {
      return receiptVerificationDecisionSchema.parse({
        valid: false,
        reason: "The receipt hash does not match its canonical contents.",
      });
    }

    return receiptVerificationDecisionSchema.parse({
      valid: true,
      receipt: signedReceipt.receipt,
    });
  } catch {
    return receiptVerificationDecisionSchema.parse({
      valid: false,
      reason: "The Ed25519 receipt signature could not be verified.",
    });
  }
}

export async function verifySignedTaskFenceReceiptChain(input: {
  candidateSignedReceipts: readonly unknown[];
  publicKeyByKeyId: ReadonlyMap<string, CryptoKey>;
}): Promise<ReceiptVerificationDecision> {
  let previousReceiptHash: string | undefined;
  let finalVerifiedReceipt: ReturnType<typeof receiptSchema.parse> | undefined;

  for (const candidateSignedReceipt of input.candidateSignedReceipts) {
    const parsedSignedReceipt = signedTaskFenceReceiptSchema.safeParse(
      candidateSignedReceipt,
    );
    if (!parsedSignedReceipt.success) {
      return { valid: false, reason: "The receipt chain contains an invalid envelope." };
    }

    const verificationKey = input.publicKeyByKeyId.get(
      parsedSignedReceipt.data.signature.keyId,
    );
    if (verificationKey === undefined) {
      return {
        valid: false,
        reason: `No verification key exists for ${parsedSignedReceipt.data.signature.keyId}.`,
      };
    }

    const verificationDecision = await verifySignedTaskFenceReceipt({
      candidateSignedReceipt: parsedSignedReceipt.data,
      publicKey: verificationKey,
    });
    if (!verificationDecision.valid) {
      return verificationDecision;
    }

    if (
      verificationDecision.receipt.previousReceiptHash !== previousReceiptHash
    ) {
      return {
        valid: false,
        reason: "The receipt chain previous-hash link is missing or incorrect.",
      };
    }

    previousReceiptHash = verificationDecision.receipt.receiptHash;
    finalVerifiedReceipt = verificationDecision.receipt;
  }

  if (finalVerifiedReceipt === undefined) {
    return { valid: false, reason: "The receipt chain is empty." };
  }

  return { valid: true, receipt: finalVerifiedReceipt };
}
