import { createHmac } from "node:crypto";
import type { PublicDemoProtectionConfiguration } from "./configuration";
import { PublicDemoSecurityEventPublisher } from "./security-events";
import type { VerifiedClientMilestoneStore } from "./security-store";

const UNATTRIBUTED_CLIENT_IDENTIFIER = "ip:unattributed";

export interface VerifiedClientMilestoneRecorder {
  recordVerifiedClient(clientIdentifier: string, observedAt: Date): void;
}

/**
 * Counts approximate visitors without preserving their network addresses.
 *
 * The HMAC is deliberately keyed. A plain hash of an IP address could be
 * reversed by testing the small address space, while a server-only HMAC secret
 * makes the stored fingerprint unusable without that secret.
 */
export class VerifiedClientMilestoneTracker
  implements VerifiedClientMilestoneRecorder
{
  private readonly clientFingerprintHmacSecret: string | null;
  private readonly milestoneThresholds: readonly number[];
  private readonly maximumTrackedClientFingerprints: number;
  private readonly milestoneStore: VerifiedClientMilestoneStore;
  private readonly securityEventPublisher: PublicDemoSecurityEventPublisher;
  private trackingLimitWarningWasLogged = false;

  constructor(input: {
    configuration: PublicDemoProtectionConfiguration;
    milestoneStore: VerifiedClientMilestoneStore;
    securityEventPublisher: PublicDemoSecurityEventPublisher;
  }) {
    this.clientFingerprintHmacSecret =
      input.configuration.clientFingerprintHmacSecret;
    this.milestoneThresholds =
      input.configuration.uniqueClientMilestoneThresholds;
    this.maximumTrackedClientFingerprints =
      input.configuration.maximumTrackedClientBuckets;
    this.milestoneStore = input.milestoneStore;
    this.securityEventPublisher = input.securityEventPublisher;
  }

  recordVerifiedClient(
    clientIdentifier: string,
    observedAt: Date,
  ): void {
    if (
      this.clientFingerprintHmacSecret === null ||
      this.milestoneThresholds.length === 0 ||
      clientIdentifier === UNATTRIBUTED_CLIENT_IDENTIFIER
    ) {
      return;
    }

    try {
      const clientFingerprint = createHmac(
        "sha256",
        this.clientFingerprintHmacSecret,
      )
        .update(clientIdentifier, "utf8")
        .digest("hex");
      const milestoneRecord =
        this.milestoneStore.recordVerifiedClientFingerprint({
          clientFingerprint,
          observedAt: observedAt.toISOString(),
          maximumTrackedClientFingerprints:
            this.maximumTrackedClientFingerprints,
          milestoneThresholds: this.milestoneThresholds,
        });

      for (const milestoneThreshold of
        milestoneRecord.newlyReachedMilestoneThresholds) {
        this.securityEventPublisher.publish({
          eventType: "verified-client-milestone-reached",
          severity: "warning",
          occurredAt: observedAt,
          summary:
            `TaskFence observed approximately ${milestoneThreshold} distinct ` +
            "Turnstile-verified client buckets. Review traffic analytics for unexpected automation.",
        });
      }

      if (
        milestoneRecord.trackingLimitWasReached &&
        !this.trackingLimitWarningWasLogged
      ) {
        this.trackingLimitWarningWasLogged = true;
        console.warn(
          "TaskFence reached its configured verified-client fingerprint storage ceiling.",
        );
      }
    } catch {
      // Milestone notifications are advisory. A counter failure must not widen
      // provider authority, reveal a client address, or change a Fence result.
      console.error(
        "TaskFence could not update its privacy-preserving verified-client milestone counter.",
      );
    }
  }
}
