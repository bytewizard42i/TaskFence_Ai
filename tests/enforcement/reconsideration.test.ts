import { describe, expect, test } from "bun:test";
import {
  reconsiderationRequestSchema,
  reconsiderationResolutionSchema,
} from "@taskfence/core";

const validRequest = {
  schemaVersion: "1.0" as const,
  requestId: "reconsideration-shopping-warranty-1",
  fenceId: "fence-shopping-1",
  triggeringActionId: "action-shopping-warranty-1",
  requestKind: "optional-protection" as const,
  title: "Would you like to consider product protection?",
  explanation:
    "The user-provided purchase history says similar headphones were replaced twice.",
  expectedBenefit: "The plan could reduce replacement cost if this item breaks.",
  riskTradeoff: "The plan adds $12 and does not guarantee every claim is covered.",
  evidence: [
    {
      source: "user-provided-history" as const,
      statement: "Two similar products were replaced during the last two years.",
    },
  ],
  proposedFenceChanges: [
    {
      field: "perActionCapMinorUnits",
      currentValue: "12000",
      proposedValue: "13200",
    },
  ],
  requestedAt: "2026-07-18T20:00:00.000Z",
  expiresAt: "2026-07-18T20:05:00.000Z",
  status: "awaiting-user" as const,
  authorityEffect: "none-until-user-approves-a-new-fence" as const,
};

describe("bounded reconsideration protocol", () => {
  test("labels an Ai recommendation as non-authoritative", () => {
    const request = reconsiderationRequestSchema.parse(validRequest);

    expect(request.status).toBe("awaiting-user");
    expect(request.authorityEffect).toBe(
      "none-until-user-approves-a-new-fence",
    );
  });

  test("requires recommendations to expire instead of remaining open forever", () => {
    expect(() =>
      reconsiderationRequestSchema.parse({
        ...validRequest,
        expiresAt: validRequest.requestedAt,
      }),
    ).toThrow();
  });

  test("requires an approval to create a different replacement Fence", () => {
    expect(() =>
      reconsiderationResolutionSchema.parse({
        schemaVersion: "1.0",
        requestId: validRequest.requestId,
        originalFenceId: validRequest.fenceId,
        resolution: "approved-new-fence",
        replacementFenceId: validRequest.fenceId,
        resolvedAt: "2026-07-18T20:01:00.000Z",
        originalDeniedActionRemainsDenied: true,
      }),
    ).toThrow();

    const resolution = reconsiderationResolutionSchema.parse({
      schemaVersion: "1.0",
      requestId: validRequest.requestId,
      originalFenceId: validRequest.fenceId,
      resolution: "approved-new-fence",
      replacementFenceId: "fence-shopping-2",
      resolvedAt: "2026-07-18T20:01:00.000Z",
      originalDeniedActionRemainsDenied: true,
    });

    expect(resolution.originalDeniedActionRemainsDenied).toBe(true);
    expect(resolution.replacementFenceId).toBe("fence-shopping-2");
  });

  test("does not allow a declined request to smuggle in a replacement Fence", () => {
    expect(() =>
      reconsiderationResolutionSchema.parse({
        schemaVersion: "1.0",
        requestId: validRequest.requestId,
        originalFenceId: validRequest.fenceId,
        resolution: "declined",
        replacementFenceId: "fence-shopping-2",
        resolvedAt: "2026-07-18T20:01:00.000Z",
        originalDeniedActionRemainsDenied: true,
      }),
    ).toThrow();
  });
});
