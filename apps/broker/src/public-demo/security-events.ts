export type PublicDemoSecurityEventSeverity = "warning" | "critical";

export type PublicDemoSecurityEventType =
  | "client-rate-limit-reached"
  | "concurrency-limit-reached"
  | "daily-budget-reached"
  | "daily-budget-storage-unavailable"
  | "invalid-trusted-clock"
  | "invalid-browser-origin"
  | "oversized-request-body"
  | "verified-client-milestone-reached"
  | "circuit-breaker-opened";

export interface PublicDemoSecurityEvent {
  eventId: string;
  eventType: PublicDemoSecurityEventType;
  severity: PublicDemoSecurityEventSeverity;
  occurredAt: string;
  summary: string;
}

export type PublicDemoSecurityEventSubscriber = (
  event: PublicDemoSecurityEvent,
) => void;

/**
 * Small in-process publisher with deliberately reduced event payloads.
 * Subscribers receive security facts, never client addresses or raw content.
 */
export class PublicDemoSecurityEventPublisher {
  private readonly subscribers = new Set<PublicDemoSecurityEventSubscriber>();

  subscribe(subscriber: PublicDemoSecurityEventSubscriber): () => void {
    this.subscribers.add(subscriber);
    return () => this.subscribers.delete(subscriber);
  }

  publish(input: {
    eventType: PublicDemoSecurityEventType;
    severity: PublicDemoSecurityEventSeverity;
    occurredAt: Date;
    summary: string;
  }): PublicDemoSecurityEvent {
    const event: PublicDemoSecurityEvent = {
      eventId: crypto.randomUUID(),
      eventType: input.eventType,
      severity: input.severity,
      occurredAt: input.occurredAt.toISOString(),
      summary: input.summary,
    };

    for (const subscriber of this.subscribers) {
      try {
        subscriber(event);
      } catch {
        // Alert delivery is intentionally downstream of enforcement. A broken
        // subscriber must never turn a denied request into an allowed request.
      }
    }
    return event;
  }
}
