import { describe, expect, test } from "bun:test";
import {
  TASKFENCE_SCHEMA_VERSION,
  createShoppingFence,
  inspectProtocolRecordVersion,
} from "@taskfence/core";

const deterministicNow = new Date("2026-07-18T18:00:00.000Z");

describe("TaskFence protocol schema versions", () => {
  test("accepts the exact supported protocol version", () => {
    expect(
      inspectProtocolRecordVersion(createShoppingFence(deterministicNow)),
    ).toEqual({
      kind: "supported",
      schemaVersion: TASKFENCE_SCHEMA_VERSION,
    });
  });

  test("fails closed when the schema version is missing or malformed", () => {
    for (const candidateRecord of [
      null,
      "not-a-record",
      {},
      { schemaVersion: 1 },
    ]) {
      expect(inspectProtocolRecordVersion(candidateRecord).reasonCode).toBe(
        "DENY_SCHEMA_VERSION_MISSING",
      );
    }
  });

  test("rejects old and future versions without silently migrating authority", () => {
    for (const unsupportedSchemaVersion of ["0.9", "1.1", "2.0"]) {
      const decision = inspectProtocolRecordVersion({
        schemaVersion: unsupportedSchemaVersion,
      });

      expect(decision.kind).toBe("deny");
      if (decision.kind === "deny") {
        expect(decision.reasonCode).toBe("DENY_SCHEMA_VERSION_UNSUPPORTED");
      }
    }
  });
});
