import { describe, expect, test } from "bun:test";
import {
  TaskFenceSafeStructuredLogger,
  type TaskFenceSafeLogSeverity,
} from "../../apps/broker/src/observability/safe-structured-logger";

interface CapturedSafeLogRecord {
  severity: TaskFenceSafeLogSeverity;
  serializedRecord: string;
}

function createDeterministicLogger(
  capturedRecords: CapturedSafeLogRecord[],
): TaskFenceSafeStructuredLogger {
  let monotonicTimeMilliseconds = 100;
  return new TaskFenceSafeStructuredLogger({
    sink: (record) => capturedRecords.push(record),
    trustedClock: () => new Date("2026-07-19T19:00:00.000Z"),
    trustedMonotonicClockMilliseconds: () => {
      monotonicTimeMilliseconds += 25;
      return monotonicTimeMilliseconds;
    },
    trustedRequestIdentifierFactory: () =>
      "00000000-0000-4000-8000-000000000001",
  });
}

describe("TaskFence privacy-safe structured logging", () => {
  test("records fixed request metadata without serializing response evidence", async () => {
    const capturedRecords: CapturedSafeLogRecord[] = [];
    const logger = createDeterministicLogger(capturedRecords);
    const sensitiveResponseMarker =
      "PROMPT_SECRET_NONCE_PROVIDER_RESULT_RECEIPT_MUST_NOT_BE_LOGGED";

    const response = await logger.observeHttpRequest({
      routeIdentifier: "public-purchase-demo-run",
      handler: () =>
        Response.json({ sensitiveResponseMarker }, { status: 200 }),
    });

    expect(response.status).toBe(200);
    expect(capturedRecords).toHaveLength(1);
    expect(capturedRecords[0]?.severity).toBe("information");
    expect(JSON.parse(capturedRecords[0]!.serializedRecord)).toMatchObject({
      eventType: "http-request-completed",
      routeIdentifier: "public-purchase-demo-run",
      requestOutcome: "completed",
      httpStatus: 200,
      durationMilliseconds: 25,
    });
    expect(capturedRecords[0]?.serializedRecord).not.toContain(
      sensitiveResponseMarker,
    );
  });

  test("records failure metadata without serializing a caught error message", async () => {
    const capturedRecords: CapturedSafeLogRecord[] = [];
    const logger = createDeterministicLogger(capturedRecords);
    const sensitiveErrorMessage =
      "OPENAI_KEY_PROMPT_PROVIDER_RESPONSE_MUST_NOT_BE_LOGGED";

    await expect(
      logger.observeHttpRequest({
        routeIdentifier: "public-purchase-lifecycle-control",
        handler: () => {
          throw new Error(sensitiveErrorMessage);
        },
      }),
    ).rejects.toThrow(sensitiveErrorMessage);

    expect(capturedRecords).toHaveLength(1);
    expect(capturedRecords[0]?.severity).toBe("error");
    expect(capturedRecords[0]?.serializedRecord).toContain('"httpStatus":500');
    expect(capturedRecords[0]?.serializedRecord).not.toContain(
      sensitiveErrorMessage,
    );
  });

  test("does not let a failed log sink change the broker response", async () => {
    const logger = new TaskFenceSafeStructuredLogger({
      sink: () => {
        throw new Error("Simulated unavailable logging transport.");
      },
    });

    const response = await logger.observeHttpRequest({
      routeIdentifier: "public-purchase-demo-run",
      handler: () => new Response(null, { status: 403 }),
    });

    expect(response.status).toBe(403);
  });
});
