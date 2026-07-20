import type { PublicDemoProtectionConfiguration } from "./configuration";
import {
  InMemoryPublicDemoDailyBudgetCounter,
  type PublicDemoDailyBudgetCounter,
} from "./daily-budget";
import {
  InMemoryPublicDemoSecurityStore,
  type PublicDemoCircuitBreaker,
} from "./security-store";
import { PublicDemoSecurityEventPublisher } from "./security-events";
import type { VerifiedClientMilestoneRecorder } from "./verified-client-milestone-tracker";

interface ClientRequestWindow {
  windowStartedAtMilliseconds: number;
  requestCount: number;
}

export interface PublicDemoAdmissionRejection {
  allowed: false;
  httpStatus: 429 | 503;
  reasonCode:
    | "PUBLIC_DEMO_DISABLED"
    | "CLIENT_RATE_LIMIT_REACHED"
    | "DAILY_RUN_LIMIT_REACHED"
    | "DAILY_BUDGET_STORAGE_UNAVAILABLE"
    | "CONCURRENCY_LIMIT_REACHED"
    | "CIRCUIT_BREAKER_OPEN"
    | "INVALID_TRUSTED_CLOCK";
  humanReason: string;
  retryAfterSeconds: number;
}

export interface PublicDemoAdmissionLease {
  allowed: true;
  requestLimit: number;
  remainingClientRequests: number;
  clientWindowResetAfterSeconds: number;
  release(): void;
}

export type PublicDemoRequestAdmission =
  | PublicDemoAdmissionRejection
  | PublicDemoAdmissionLease;

/**
 * In-memory fail-closed admission gate for the public hackathon demonstration.
 *
 * This is an application safety ceiling, not a replacement for Cloudflare bot
 * checks and rate limiting. Its job is to keep provider calls bounded even if
 * the outer gateway is misconfigured or temporarily ineffective.
 */
export class PublicDemoRequestGate {
  private readonly configuration: PublicDemoProtectionConfiguration;
  private readonly trustedClock: () => Date;
  private readonly dailyBudgetCounter: PublicDemoDailyBudgetCounter;
  private readonly circuitBreaker: PublicDemoCircuitBreaker;
  private readonly securityEventPublisher: PublicDemoSecurityEventPublisher;
  private readonly verifiedClientMilestoneTracker:
    | VerifiedClientMilestoneRecorder
    | null;
  private readonly clientRequestWindows = new Map<string, ClientRequestWindow>();
  private activeRequestCount = 0;

  constructor(input: {
    configuration: PublicDemoProtectionConfiguration;
    trustedClock?: () => Date;
    dailyBudgetCounter?: PublicDemoDailyBudgetCounter;
    circuitBreaker?: PublicDemoCircuitBreaker;
    securityEventPublisher?: PublicDemoSecurityEventPublisher;
    verifiedClientMilestoneTracker?: VerifiedClientMilestoneRecorder;
  }) {
    this.configuration = input.configuration;
    this.trustedClock = input.trustedClock ?? (() => new Date());
    this.dailyBudgetCounter =
      input.dailyBudgetCounter ?? new InMemoryPublicDemoDailyBudgetCounter();
    this.circuitBreaker =
      input.circuitBreaker ?? new InMemoryPublicDemoSecurityStore();
    this.securityEventPublisher =
      input.securityEventPublisher ?? new PublicDemoSecurityEventPublisher();
    this.verifiedClientMilestoneTracker =
      input.verifiedClientMilestoneTracker ?? null;
  }

  tryAcquire(clientIdentifier: string): PublicDemoRequestAdmission {
    if (!this.configuration.publicDemoEnabled) {
      return {
        allowed: false,
        httpStatus: 503,
        reasonCode: "PUBLIC_DEMO_DISABLED",
        humanReason:
          "The public TaskFence demonstration is temporarily disabled by its operator safety switch.",
        retryAfterSeconds: 60,
      };
    }

    const trustedNow = this.trustedClock();
    const trustedNowMilliseconds = trustedNow.getTime();
    if (!Number.isFinite(trustedNowMilliseconds)) {
      return {
        allowed: false,
        httpStatus: 503,
        reasonCode: "INVALID_TRUSTED_CLOCK",
        humanReason:
          "TaskFence could not read a trustworthy time, so the public demonstration failed closed.",
        retryAfterSeconds: 60,
      };
    }

    // The HTTP route calls this gate only after Turnstile succeeds. Record the
    // approximate visitor before budget and circuit rejection so John can see
    // verified audience growth even when paid provider capacity is exhausted.
    this.verifiedClientMilestoneTracker?.recordVerifiedClient(
      clientIdentifier,
      trustedNow,
    );

    try {
      if (this.circuitBreaker.isOpen()) {
        return {
          allowed: false,
          httpStatus: 503,
          reasonCode: "CIRCUIT_BREAKER_OPEN",
          humanReason:
            "The TaskFence public demonstration circuit breaker is open. New provider runs are blocked pending operator review.",
          retryAfterSeconds: 300,
        };
      }
    } catch {
      this.publishSecurityEvent({
        eventType: "daily-budget-storage-unavailable",
        severity: "critical",
        occurredAt: trustedNow,
        summary:
          "TaskFence could not verify the persistent circuit-breaker state and failed closed.",
      });
      return {
        allowed: false,
        httpStatus: 503,
        reasonCode: "DAILY_BUDGET_STORAGE_UNAVAILABLE",
        humanReason:
          "TaskFence could not verify its persistent safety state, so the public demonstration failed closed.",
        retryAfterSeconds: 60,
      };
    }

    const clientBucketIdentifier = this.resolveClientBucketIdentifier(
      clientIdentifier,
      trustedNowMilliseconds,
    );
    const clientWindow = this.readCurrentClientWindow(
      clientBucketIdentifier,
      trustedNowMilliseconds,
    );
    const clientWindowElapsedMilliseconds =
      trustedNowMilliseconds - clientWindow.windowStartedAtMilliseconds;
    const clientWindowResetAfterSeconds = Math.max(
      1,
      Math.ceil(
        (this.configuration.clientWindowMilliseconds -
          clientWindowElapsedMilliseconds) /
          1_000,
      ),
    );

    if (
      clientWindow.requestCount >=
      this.configuration.maximumRequestsPerClientWindow
    ) {
      this.publishSecurityEvent({
        eventType: "client-rate-limit-reached",
        severity: "warning",
        occurredAt: trustedNow,
        summary:
          "One public-demo client bucket reached its configured request-window limit.",
      });
      return {
        allowed: false,
        httpStatus: 429,
        reasonCode: "CLIENT_RATE_LIMIT_REACHED",
        humanReason:
          "This visitor has reached the TaskFence demonstration request limit for the current window.",
        retryAfterSeconds: clientWindowResetAfterSeconds,
      };
    }

    // Count even a later concurrency rejection against the client window so a
    // busy attacker cannot hammer the global concurrency boundary for free.
    clientWindow.requestCount += 1;

    if (
      this.activeRequestCount >=
      this.configuration.maximumConcurrentRequests
    ) {
      this.publishSecurityEvent({
        eventType: "concurrency-limit-reached",
        severity: "warning",
        occurredAt: trustedNow,
        summary:
          "The public demo reached its configured simultaneous-run limit.",
      });
      return {
        allowed: false,
        httpStatus: 503,
        reasonCode: "CONCURRENCY_LIMIT_REACHED",
        humanReason:
          "The TaskFence public demonstration is already processing its maximum number of runs.",
        retryAfterSeconds: 5,
      };
    }

    const utcDayIdentifier = trustedNow.toISOString().slice(0, 10);
    let dailyBudgetWasConsumed: boolean;
    try {
      dailyBudgetWasConsumed = this.dailyBudgetCounter.tryConsume(
        utcDayIdentifier,
        this.configuration.maximumRequestsPerUtcDay,
      );
    } catch {
      this.publishSecurityEvent({
        eventType: "daily-budget-storage-unavailable",
        severity: "critical",
        occurredAt: trustedNow,
        summary:
          "TaskFence could not consume its persistent daily budget and failed closed.",
      });
      return {
        allowed: false,
        httpStatus: 503,
        reasonCode: "DAILY_BUDGET_STORAGE_UNAVAILABLE",
        humanReason:
          "TaskFence could not verify its persistent daily budget, so the public demonstration failed closed.",
        retryAfterSeconds: 60,
      };
    }

    if (!dailyBudgetWasConsumed) {
      const nextUtcDayMilliseconds = Date.UTC(
        trustedNow.getUTCFullYear(),
        trustedNow.getUTCMonth(),
        trustedNow.getUTCDate() + 1,
      );
      this.publishSecurityEvent({
        eventType: "daily-budget-reached",
        severity: "critical",
        occurredAt: trustedNow,
        summary:
          "The public demo reached its persistent daily run ceiling. New runs were stopped.",
      });
      return {
        allowed: false,
        httpStatus: 429,
        reasonCode: "DAILY_RUN_LIMIT_REACHED",
        humanReason:
          "The TaskFence public demonstration reached its hard persistent daily safety ceiling.",
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((nextUtcDayMilliseconds - trustedNowMilliseconds) / 1_000),
        ),
      };
    }

    this.activeRequestCount += 1;

    let leaseHasBeenReleased = false;
    return {
      allowed: true,
      requestLimit: this.configuration.maximumRequestsPerClientWindow,
      remainingClientRequests: Math.max(
        0,
        this.configuration.maximumRequestsPerClientWindow -
          clientWindow.requestCount,
      ),
      clientWindowResetAfterSeconds,
      release: () => {
        if (leaseHasBeenReleased) {
          return;
        }
        leaseHasBeenReleased = true;
        this.activeRequestCount = Math.max(0, this.activeRequestCount - 1);
      },
    };
  }

  private resolveClientBucketIdentifier(
    requestedClientIdentifier: string,
    trustedNowMilliseconds: number,
  ): string {
    if (this.clientRequestWindows.has(requestedClientIdentifier)) {
      return requestedClientIdentifier;
    }

    if (
      this.clientRequestWindows.size <
      this.configuration.maximumTrackedClientBuckets
    ) {
      return requestedClientIdentifier;
    }

    for (const [clientIdentifier, requestWindow] of this.clientRequestWindows) {
      if (
        trustedNowMilliseconds - requestWindow.windowStartedAtMilliseconds >=
        this.configuration.clientWindowMilliseconds
      ) {
        this.clientRequestWindows.delete(clientIdentifier);
      }
    }

    if (
      this.clientRequestWindows.size <
      this.configuration.maximumTrackedClientBuckets
    ) {
      return requestedClientIdentifier;
    }

    // Bound memory even if an attacker presents an unlimited number of source
    // addresses. New addresses share a deliberately conservative overflow bin.
    return "ip:overflow";
  }

  private readCurrentClientWindow(
    clientIdentifier: string,
    trustedNowMilliseconds: number,
  ): ClientRequestWindow {
    const existingWindow = this.clientRequestWindows.get(clientIdentifier);
    if (
      existingWindow !== undefined &&
      trustedNowMilliseconds - existingWindow.windowStartedAtMilliseconds <
        this.configuration.clientWindowMilliseconds
    ) {
      return existingWindow;
    }

    const newWindow: ClientRequestWindow = {
      windowStartedAtMilliseconds: trustedNowMilliseconds,
      requestCount: 0,
    };
    this.clientRequestWindows.set(clientIdentifier, newWindow);
    return newWindow;
  }

  private publishSecurityEvent(input: Parameters<
    PublicDemoSecurityEventPublisher["publish"]
  >[0]): void {
    this.securityEventPublisher.publish(input);
  }
}
