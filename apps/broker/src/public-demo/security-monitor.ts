import type { PublicDemoSecurityStore } from "./security-store";
import {
  PublicDemoSecurityEventPublisher,
  type PublicDemoSecurityEvent,
} from "./security-events";

/** Persists alerts and opens the circuit on critical or repeated anomalies. */
export class PublicDemoSecurityMonitor {
  private readonly warningEventTimes: number[] = [];

  constructor(input: {
    publisher: PublicDemoSecurityEventPublisher;
    securityStore: PublicDemoSecurityStore;
    warningEventsBeforeCircuitTrip: number;
    warningWindowMilliseconds: number;
  }) {
    input.publisher.subscribe((event) => {
      this.handleSecurityEvent({
        event,
        securityStore: input.securityStore,
        warningEventsBeforeCircuitTrip:
          input.warningEventsBeforeCircuitTrip,
        warningWindowMilliseconds: input.warningWindowMilliseconds,
      });
    });
  }

  private handleSecurityEvent(input: {
    event: PublicDemoSecurityEvent;
    securityStore: PublicDemoSecurityStore;
    warningEventsBeforeCircuitTrip: number;
    warningWindowMilliseconds: number;
  }): void {
    // Audience milestones are useful operator notifications, but a milestone
    // is not evidence of hostile behavior by itself. Queue it even when the
    // safety circuit is already open, and never let it contribute to the
    // repeated-anomaly trip counter.
    if (input.event.eventType === "verified-client-milestone-reached") {
      input.securityStore.enqueue(input.event);
      return;
    }

    // One critical circuit alert is enough. Once the authoritative breaker is
    // open, suppress repeated attacker noise so an email outage cannot grow
    // the durable outbox without bound.
    if (input.securityStore.isOpen()) {
      return;
    }

    input.securityStore.enqueue(input.event);

    if (input.event.severity === "critical") {
      input.securityStore.trip(input.event.eventType, input.event.occurredAt);
      this.enqueueCircuitOpenedEvent(input.securityStore, input.event.occurredAt);
      return;
    }

    const eventTime = new Date(input.event.occurredAt).getTime();
    this.warningEventTimes.push(eventTime);
    const earliestAllowedTime = eventTime - input.warningWindowMilliseconds;
    while (
      this.warningEventTimes.length > 0 &&
      (this.warningEventTimes[0] ?? eventTime) < earliestAllowedTime
    ) {
      this.warningEventTimes.shift();
    }

    if (
      this.warningEventTimes.length >= input.warningEventsBeforeCircuitTrip
    ) {
      input.securityStore.trip("repeated-security-anomalies", input.event.occurredAt);
      this.enqueueCircuitOpenedEvent(input.securityStore, input.event.occurredAt);
      this.warningEventTimes.length = 0;
    }
  }

  private enqueueCircuitOpenedEvent(
    securityStore: PublicDemoSecurityStore,
    occurredAt: string,
  ): void {
    securityStore.enqueue({
      eventId: crypto.randomUUID(),
      eventType: "circuit-breaker-opened",
      severity: "critical",
      occurredAt,
      summary:
        "TaskFence opened its persistent public-demo circuit breaker. New provider runs are blocked until an operator performs an offline reset.",
    });
  }
}
