export type TaskFenceSafeLogSeverity = "information" | "warning" | "error";
export type TaskFenceObservedRouteIdentifier =
  | "public-purchase-demo-run"
  | "public-purchase-lifecycle-control";

interface TaskFenceSafeStructuredLogSinkInput {
  severity: TaskFenceSafeLogSeverity;
  serializedRecord: string;
}

export type TaskFenceSafeStructuredLogSink = (
  input: TaskFenceSafeStructuredLogSinkInput,
) => void;

interface TaskFenceSafeStructuredLoggerOptions {
  sink?: TaskFenceSafeStructuredLogSink;
  trustedClock?: () => Date;
  trustedMonotonicClockMilliseconds?: () => number;
  trustedRequestIdentifierFactory?: () => string;
}

const defaultSafeStructuredLogSink: TaskFenceSafeStructuredLogSink = ({
  severity,
  serializedRecord,
}) => {
  if (severity === "error") {
    console.error(serializedRecord);
    return;
  }
  if (severity === "warning") {
    console.warn(serializedRecord);
    return;
  }
  console.info(serializedRecord);
};

/**
 * Emits an intentionally closed set of operational facts.
 *
 * This class does not accept a Request, Response body, Error, client address,
 * prompt, provider result, nonce, credential, or receipt. Keeping those values
 * out of the API makes accidental sensitive logging substantially harder than
 * relying on every caller to remember a redaction list.
 */
export class TaskFenceSafeStructuredLogger {
  private readonly sink: TaskFenceSafeStructuredLogSink;
  private readonly trustedClock: () => Date;
  private readonly trustedMonotonicClockMilliseconds: () => number;
  private readonly trustedRequestIdentifierFactory: () => string;

  constructor(options: TaskFenceSafeStructuredLoggerOptions = {}) {
    this.sink = options.sink ?? defaultSafeStructuredLogSink;
    this.trustedClock = options.trustedClock ?? (() => new Date());
    this.trustedMonotonicClockMilliseconds =
      options.trustedMonotonicClockMilliseconds ?? (() => performance.now());
    this.trustedRequestIdentifierFactory =
      options.trustedRequestIdentifierFactory ?? (() => crypto.randomUUID());
  }

  recordBrokerStarted(input: {
    listeningPort: number;
    publicDemoEnabled: boolean;
  }): void {
    this.writeSafely({
      schemaVersion: "1.0",
      occurredAt: this.trustedClock().toISOString(),
      service: "taskfence-broker",
      eventType: "broker-started",
      listeningPort: input.listeningPort,
      publicDemoEnabled: input.publicDemoEnabled,
    });
  }

  async observeHttpRequest(input: {
    routeIdentifier: TaskFenceObservedRouteIdentifier;
    handler: () => Promise<Response> | Response;
  }): Promise<Response> {
    const requestIdentifier = this.trustedRequestIdentifierFactory();
    const requestStartedAtMilliseconds =
      this.trustedMonotonicClockMilliseconds();

    try {
      const response = await input.handler();
      this.recordHttpRequestCompletion({
        requestIdentifier,
        routeIdentifier: input.routeIdentifier,
        httpStatus: response.status,
        requestStartedAtMilliseconds,
      });
      return response;
    } catch (unloggedHandlerFailure) {
      /*
       * Never serialize the caught Error. Messages from providers, libraries,
       * or remote APIs can contain request fragments or other sensitive data.
       */
      this.recordHttpRequestCompletion({
        requestIdentifier,
        routeIdentifier: input.routeIdentifier,
        httpStatus: 500,
        requestStartedAtMilliseconds,
      });
      throw unloggedHandlerFailure;
    }
  }

  private recordHttpRequestCompletion(input: {
    requestIdentifier: string;
    routeIdentifier: TaskFenceObservedRouteIdentifier;
    httpStatus: number;
    requestStartedAtMilliseconds: number;
  }): void {
    const durationMilliseconds = Math.max(
      0,
      Math.round(
        this.trustedMonotonicClockMilliseconds() -
          input.requestStartedAtMilliseconds,
      ),
    );
    const requestOutcome =
      input.httpStatus >= 500
        ? "failed"
        : input.httpStatus >= 400
          ? "rejected"
          : "completed";
    const severity: TaskFenceSafeLogSeverity =
      requestOutcome === "failed"
        ? "error"
        : requestOutcome === "rejected"
          ? "warning"
          : "information";

    this.writeSafely(
      {
        schemaVersion: "1.0",
        occurredAt: this.trustedClock().toISOString(),
        service: "taskfence-broker",
        eventType: "http-request-completed",
        requestIdentifier: input.requestIdentifier,
        routeIdentifier: input.routeIdentifier,
        requestOutcome,
        httpStatus: input.httpStatus,
        durationMilliseconds,
      },
      severity,
    );
  }

  private writeSafely(
    fixedRecord: Record<string, boolean | number | string>,
    severity: TaskFenceSafeLogSeverity = "information",
  ): void {
    try {
      this.sink({
        severity,
        serializedRecord: JSON.stringify(fixedRecord),
      });
    } catch {
      // Observability is downstream of enforcement. A broken log sink must
      // never convert a denial into an allow or stop the safety circuit.
    }
  }
}
