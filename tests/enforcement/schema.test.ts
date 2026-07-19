import { describe, expect, test } from "bun:test";
import {
  actionEnvelopeSchema,
  assertDemoLandProviderIsolation,
  createShoppingAction,
  createShoppingFence,
  evaluateUntrustedAction,
  type TaskFenceProviders,
} from "@taskfence/core";

const deterministicNow = new Date("2026-07-18T18:00:00.000Z");

describe("TaskFence boundary validation", () => {
  test("rejects an action with an amount but no currency", () => {
    const candidateAction = {
      ...createShoppingAction(deterministicNow),
      currency: undefined,
    };

    expect(actionEnvelopeSchema.safeParse(candidateAction).success).toBe(false);
  });

  test("rejects payment scopes without explicit money terms", () => {
    const candidateAction = {
      ...createShoppingAction(deterministicNow),
      amountMinorUnits: undefined,
      currency: undefined,
    };

    expect(actionEnvelopeSchema.safeParse(candidateAction).success).toBe(false);
  });

  test("fails closed when untrusted payloads do not match the schemas", () => {
    const decision = evaluateUntrustedAction(
      { fenceId: "not-a-complete-fence" },
      { actionId: "not-a-complete-action" },
      { now: deterministicNow },
    );

    expect(decision.reasonCode).toBe("DENY_INVALID_INPUT");
  });

  test("rejects externally effective providers from DemoLand composition", () => {
    const harmlessProvenance = {
      providerId: "fixture",
      displayName: "Fixture provider",
      evidenceKind: "simulated" as const,
      createsExternalEffects: false,
      sourceReference: "tests/enforcement/schema.test.ts",
    };
    const unsafeProvenance = {
      ...harmlessProvenance,
      providerId: "unsafe-tool",
      createsExternalEffects: true,
    };
    const unavailable = async () => {
      throw new Error("This contract-only fixture must not execute.");
    };

    const providerBundle = {
      mode: "demoLand",
      grants: {
        provenance: harmlessProvenance,
        issueGrant: unavailable,
        delegateGrant: unavailable,
        authorizeAndSpend: unavailable,
        revokeGrant: unavailable,
        isGrantActive: unavailable,
      },
      ledger: {
        provenance: harmlessProvenance,
        reserve: unavailable,
        settle: unavailable,
        release: unavailable,
        appendReceipt: unavailable,
      },
      tools: {
        provenance: unsafeProvenance,
        execute: unavailable,
      },
      agent: {
        provenance: harmlessProvenance,
        proposeAction: unavailable,
        explainDecision: unavailable,
      },
      clock: {
        provenance: harmlessProvenance,
        now: () => deterministicNow,
      },
    } as unknown as TaskFenceProviders;

    expect(() => assertDemoLandProviderIsolation(providerBundle)).toThrow(
      "DemoLand cannot load provider unsafe-tool",
    );
  });

  test("accepts the canonical shopping examples", () => {
    expect(createShoppingFence(deterministicNow).mode).toBe("demoLand");
    expect(createShoppingAction(deterministicNow).currency).toBe("USD");
  });
});
