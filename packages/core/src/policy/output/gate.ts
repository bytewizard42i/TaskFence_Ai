import {
  normalizedProviderResultSchema,
  resultPolicySchema,
  type NormalizedProviderResult,
  type OutputClassification,
  type OutputGateDecision,
  type OutputGateReasonCode,
  type ResultPolicy,
} from "./schema";

const outputClassificationRank: Record<OutputClassification, number> = {
  public: 0,
  private: 1,
  secret: 2,
};

function denyOutput(
  reasonCode: Exclude<OutputGateReasonCode, "ALLOW_OUTPUT_WITHIN_POLICY">,
  humanReason: string,
): OutputGateDecision {
  return { kind: "deny", reasonCode, humanReason };
}

function containsAnyDeclaredField(
  providerResult: NormalizedProviderResult,
  declaredFieldNames: readonly string[],
): boolean {
  return providerResult.records.some((providerRecord) =>
    declaredFieldNames.some((fieldName) => fieldName in providerRecord),
  );
}

function sanitizeProviderRecords(
  resultPolicy: ResultPolicy,
  providerResult: NormalizedProviderResult,
): Array<Record<string, unknown>> {
  const allowedOutputFields = new Set(resultPolicy.allowedOutputFields);
  const forbiddenOutputFields = new Set(resultPolicy.forbiddenOutputFields);
  const sensitiveOutputFieldsToRedact = new Set<string>();

  if (resultPolicy.secretDataHandling === "redact") {
    for (const secretField of providerResult.secretFields) {
      sensitiveOutputFieldsToRedact.add(secretField);
    }
  }
  if (resultPolicy.personalDataHandling === "redact") {
    for (const personalDataField of providerResult.personalDataFields) {
      sensitiveOutputFieldsToRedact.add(personalDataField);
    }
  }

  return providerResult.records.map((providerRecord) => {
    const sanitizedProviderRecord: Record<string, unknown> = {};

    for (const [fieldName, fieldValue] of Object.entries(providerRecord)) {
      if (
        allowedOutputFields.has(fieldName) &&
        !forbiddenOutputFields.has(fieldName) &&
        !sensitiveOutputFieldsToRedact.has(fieldName)
      ) {
        sanitizedProviderRecord[fieldName] = fieldValue;
      }
    }

    return sanitizedProviderRecord;
  });
}

function measureUtf8JsonBytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength;
}

/**
 * Provider output remains untrusted until this deterministic gate returns allow.
 * The agent receives only the returned sanitized output, never the candidate input.
 */
export function gateProviderOutput(
  candidateResultPolicy: unknown,
  candidateProviderResult: unknown,
): OutputGateDecision {
  const parsedResultPolicy = resultPolicySchema.safeParse(candidateResultPolicy);
  const parsedProviderResult = normalizedProviderResultSchema.safeParse(
    candidateProviderResult,
  );

  if (!parsedResultPolicy.success || !parsedProviderResult.success) {
    return denyOutput(
      "DENY_OUTPUT_INVALID",
      "The Result Policy or normalized provider result failed validation.",
    );
  }

  const resultPolicy = parsedResultPolicy.data;
  const providerResult = parsedProviderResult.data;

  if (
    outputClassificationRank[providerResult.classification] >
    outputClassificationRank[resultPolicy.maximumClassification]
  ) {
    return denyOutput(
      "DENY_OUTPUT_CLASSIFICATION",
      `Provider output classification ${providerResult.classification} exceeds the Fence limit ${resultPolicy.maximumClassification}.`,
    );
  }

  if (providerResult.records.length > resultPolicy.maximumRecords) {
    return denyOutput(
      "DENY_OUTPUT_RECORD_LIMIT",
      "Provider output contains more records than the Fence permits.",
    );
  }

  if (
    resultPolicy.forbiddenFieldBehavior === "deny" &&
    containsAnyDeclaredField(
      providerResult,
      resultPolicy.forbiddenOutputFields,
    )
  ) {
    return denyOutput(
      "DENY_OUTPUT_FORBIDDEN_FIELD",
      "Provider output contains a field that the Fence explicitly forbids.",
    );
  }

  if (
    resultPolicy.secretDataHandling === "deny" &&
    containsAnyDeclaredField(providerResult, providerResult.secretFields)
  ) {
    return denyOutput(
      "DENY_OUTPUT_SECRET_DATA",
      "Provider output contains secret data that this Fence may not disclose.",
    );
  }

  if (
    resultPolicy.personalDataHandling === "deny" &&
    containsAnyDeclaredField(providerResult, providerResult.personalDataFields)
  ) {
    return denyOutput(
      "DENY_OUTPUT_PERSONAL_DATA",
      "Provider output contains personal data that this Fence may not disclose.",
    );
  }

  const sanitizedProviderRecords = sanitizeProviderRecords(
    resultPolicy,
    providerResult,
  );
  const outputForAgent =
    resultPolicy.returnMode === "summary-only"
      ? {
          providerId: providerResult.providerId,
          classification: providerResult.classification,
          records: [],
          summary: `Provider returned ${sanitizedProviderRecords.length} policy-compliant record(s).`,
          memoryMode: resultPolicy.memoryMode,
          retentionMode: resultPolicy.retentionMode,
        }
      : {
          providerId: providerResult.providerId,
          classification: providerResult.classification,
          records: sanitizedProviderRecords,
          memoryMode: resultPolicy.memoryMode,
          retentionMode: resultPolicy.retentionMode,
        };

  if (measureUtf8JsonBytes(outputForAgent) > resultPolicy.maximumBytes) {
    return denyOutput(
      "DENY_OUTPUT_BYTE_LIMIT",
      "Sanitized provider output exceeds the Fence byte limit.",
    );
  }

  return {
    kind: "allow",
    reasonCode: "ALLOW_OUTPUT_WITHIN_POLICY",
    humanReason: "Provider output was reduced to the fields and detail permitted by the Fence.",
    output: outputForAgent,
  };
}
