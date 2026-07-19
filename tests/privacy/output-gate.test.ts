import { describe, expect, test } from "bun:test";
import {
  gateProviderOutput,
  resultPolicySchema,
  type NormalizedProviderResult,
  type ResultPolicy,
} from "@taskfence/core";

function createResultPolicy(
  overrides: Partial<ResultPolicy> = {},
): ResultPolicy {
  return resultPolicySchema.parse({
    allowedOutputFields: ["item", "price", "orderId"],
    forbiddenOutputFields: ["internalToken"],
    forbiddenFieldBehavior: "deny",
    maximumClassification: "private",
    maximumBytes: 4_096,
    maximumRecords: 3,
    secretDataHandling: "deny",
    personalDataHandling: "redact",
    memoryMode: "summary-only",
    returnMode: "allowed-fields",
    retentionMode: "audit-hash-only",
    ...overrides,
  });
}

function createProviderResult(
  overrides: Partial<NormalizedProviderResult> = {},
): NormalizedProviderResult {
  return {
    providerId: "simulated-grocery-provider",
    classification: "private",
    records: [
      {
        item: "apples",
        price: "499",
        orderId: "order-safe-001",
        internalNote: "never-authorized",
      },
    ],
    secretFields: [],
    personalDataFields: [],
    ...overrides,
  };
}

describe("TaskFence output disclosure gate", () => {
  test("returns only explicitly allowed provider fields", () => {
    const decision = gateProviderOutput(
      createResultPolicy(),
      createProviderResult(),
    );

    expect(decision.kind).toBe("allow");
    if (decision.kind === "allow") {
      expect(decision.output.records).toEqual([
        {
          item: "apples",
          price: "499",
          orderId: "order-safe-001",
        },
      ]);
    }
  });

  test("denies an explicitly forbidden field before the agent sees output", () => {
    const decision = gateProviderOutput(
      createResultPolicy(),
      createProviderResult({
        records: [{ item: "apples", internalToken: "secret-marker-123" }],
      }),
    );

    expect(decision.kind).toBe("deny");
    expect(decision.reasonCode).toBe("DENY_OUTPUT_FORBIDDEN_FIELD");
    expect(JSON.stringify(decision)).not.toContain("secret-marker-123");
  });

  test("redacts forbidden fields when the Fence explicitly permits redaction", () => {
    const decision = gateProviderOutput(
      createResultPolicy({ forbiddenFieldBehavior: "redact" }),
      createProviderResult({
        records: [{ item: "apples", internalToken: "secret-marker-456" }],
      }),
    );

    expect(decision.kind).toBe("allow");
    expect(JSON.stringify(decision)).not.toContain("secret-marker-456");
  });

  test("denies declared secret data under a deny policy", () => {
    const decision = gateProviderOutput(
      createResultPolicy({ allowedOutputFields: ["item", "apiKey"] }),
      createProviderResult({
        records: [{ item: "apples", apiKey: "secret-marker-789" }],
        secretFields: ["apiKey"],
      }),
    );

    expect(decision.reasonCode).toBe("DENY_OUTPUT_SECRET_DATA");
    expect(JSON.stringify(decision)).not.toContain("secret-marker-789");
  });

  test("redacts declared personal data while preserving approved safe fields", () => {
    const decision = gateProviderOutput(
      createResultPolicy({ allowedOutputFields: ["item", "customerEmail"] }),
      createProviderResult({
        records: [{ item: "apples", customerEmail: "john@example.invalid" }],
        personalDataFields: ["customerEmail"],
      }),
    );

    expect(decision.kind).toBe("allow");
    if (decision.kind === "allow") {
      expect(decision.output.records).toEqual([{ item: "apples" }]);
    }
  });

  test("denies classification above the Fence ceiling", () => {
    const decision = gateProviderOutput(
      createResultPolicy({ maximumClassification: "public" }),
      createProviderResult({ classification: "private" }),
    );

    expect(decision.reasonCode).toBe("DENY_OUTPUT_CLASSIFICATION");
  });

  test("denies record and sanitized-byte limit overruns", () => {
    const recordLimitDecision = gateProviderOutput(
      createResultPolicy({ maximumRecords: 1 }),
      createProviderResult({ records: [{ item: "one" }, { item: "two" }] }),
    );
    const byteLimitDecision = gateProviderOutput(
      createResultPolicy({ maximumBytes: 1 }),
      createProviderResult(),
    );

    expect(recordLimitDecision.reasonCode).toBe("DENY_OUTPUT_RECORD_LIMIT");
    expect(byteLimitDecision.reasonCode).toBe("DENY_OUTPUT_BYTE_LIMIT");
  });

  test("returns a deterministic summary without provider fields when required", () => {
    const decision = gateProviderOutput(
      createResultPolicy({ returnMode: "summary-only" }),
      createProviderResult(),
    );

    expect(decision.kind).toBe("allow");
    if (decision.kind === "allow") {
      expect(decision.output.records).toEqual([]);
      expect(decision.output.summary).toBe(
        "Provider returned 1 policy-compliant record(s).",
      );
    }
  });

  test("rejects contradictory Result Policy field declarations", () => {
    expect(
      resultPolicySchema.safeParse({
        ...createResultPolicy(),
        allowedOutputFields: ["orderId"],
        forbiddenOutputFields: ["orderId"],
      }).success,
    ).toBe(false);
  });
});
