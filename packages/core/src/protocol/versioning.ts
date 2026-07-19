import { z } from "zod";
import { TASKFENCE_SCHEMA_VERSION } from "../schema";

export const protocolVersionDecisionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("supported"),
    schemaVersion: z.literal(TASKFENCE_SCHEMA_VERSION),
  }),
  z.object({
    kind: z.literal("deny"),
    reasonCode: z.enum([
      "DENY_SCHEMA_VERSION_MISSING",
      "DENY_SCHEMA_VERSION_UNSUPPORTED",
    ]),
    humanReason: z.string().trim().min(1),
  }),
]);
export type ProtocolVersionDecision = z.infer<
  typeof protocolVersionDecisionSchema
>;

/**
 * Enforcement boundaries never silently upgrade authority records. A migration
 * must be an explicit offline operation that validates both source and target,
 * preserves the original evidence, and creates a new record when authority could
 * change. TaskFence v1 therefore accepts exactly schema version 1.0.
 */
export function inspectProtocolRecordVersion(
  candidateProtocolRecord: unknown,
): ProtocolVersionDecision {
  if (
    typeof candidateProtocolRecord !== "object" ||
    candidateProtocolRecord === null ||
    !("schemaVersion" in candidateProtocolRecord) ||
    typeof candidateProtocolRecord.schemaVersion !== "string"
  ) {
    return {
      kind: "deny",
      reasonCode: "DENY_SCHEMA_VERSION_MISSING",
      humanReason: "The protocol record does not declare a schema version.",
    };
  }

  if (candidateProtocolRecord.schemaVersion !== TASKFENCE_SCHEMA_VERSION) {
    return {
      kind: "deny",
      reasonCode: "DENY_SCHEMA_VERSION_UNSUPPORTED",
      humanReason: `TaskFence cannot enforce schema version ${candidateProtocolRecord.schemaVersion}. Version ${TASKFENCE_SCHEMA_VERSION} is required.`,
    };
  }

  return {
    kind: "supported",
    schemaVersion: TASKFENCE_SCHEMA_VERSION,
  };
}
