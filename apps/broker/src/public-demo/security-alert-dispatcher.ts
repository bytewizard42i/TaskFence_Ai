import { createHmac } from "node:crypto";
import type { PublicDemoSecurityAlertConfiguration } from "./security-alert-configuration";
import type {
  PendingPublicDemoSecurityAlert,
  PublicDemoSecurityEventOutbox,
} from "./security-store";

const ALERT_DELIVERY_TIMEOUT_MILLISECONDS = 5_000;
const MAXIMUM_RETRY_DELAY_MILLISECONDS = 3_600_000;

/** Delivers reduced security events to n8n through an HMAC-signed webhook. */
export class PublicDemoSecurityAlertDispatcher {
  private deliveryIsInProgress = false;

  constructor(
    private readonly input: {
      configuration: PublicDemoSecurityAlertConfiguration;
      outbox: PublicDemoSecurityEventOutbox;
      trustedClock?: () => Date;
      fetchImplementation?: typeof fetch;
    },
  ) {}

  start(): void {
    if (
      this.input.configuration.webhookUrl === null ||
      this.input.configuration.webhookHmacSecret === null
    ) {
      return;
    }

    void this.dispatchPendingAlerts();
    setInterval(() => {
      void this.dispatchPendingAlerts();
    }, this.input.configuration.pollingIntervalMilliseconds);
  }

  async dispatchPendingAlerts(): Promise<void> {
    if (this.deliveryIsInProgress) return;
    const webhookUrl = this.input.configuration.webhookUrl;
    const webhookHmacSecret = this.input.configuration.webhookHmacSecret;
    if (webhookUrl === null || webhookHmacSecret === null) return;

    this.deliveryIsInProgress = true;
    try {
      const trustedNow = (this.input.trustedClock ?? (() => new Date()))();
      const pendingAlerts = this.input.outbox.readPending(
        trustedNow.toISOString(),
        this.input.configuration.maximumEventsPerDeliveryBatch,
      );

      for (const pendingAlert of pendingAlerts) {
        await this.deliverOneAlert({
          pendingAlert,
          webhookUrl,
          webhookHmacSecret,
          trustedNow,
        });
      }
    } catch {
      console.error(
        JSON.stringify({
          event: "taskfence-security-alert-dispatch-failed",
          outcome: "alert-remains-in-durable-outbox",
        }),
      );
    } finally {
      this.deliveryIsInProgress = false;
    }
  }

  private async deliverOneAlert(input: {
    pendingAlert: PendingPublicDemoSecurityAlert;
    webhookUrl: string;
    webhookHmacSecret: string;
    trustedNow: Date;
  }): Promise<void> {
    const webhookBody = JSON.stringify({
      schemaVersion: "1.0",
      source: "taskfence-public-demo-security",
      eventId: input.pendingAlert.eventId,
      eventType: input.pendingAlert.eventType,
      severity: input.pendingAlert.severity,
      occurredAt: input.pendingAlert.occurredAt,
      summary: input.pendingAlert.summary,
    });
    const webhookSignature = createHmac(
      "sha256",
      input.webhookHmacSecret,
    )
      .update(webhookBody)
      .digest("hex");

    try {
      const response = await (this.input.fetchImplementation ?? fetch)(
        input.webhookUrl,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-TaskFence-Event-Id": input.pendingAlert.eventId,
            "X-TaskFence-Signature": `sha256=${webhookSignature}`,
          },
          body: webhookBody,
          signal: AbortSignal.timeout(ALERT_DELIVERY_TIMEOUT_MILLISECONDS),
        },
      );
      if (!response.ok) {
        throw new Error(`Security webhook returned HTTP ${response.status}.`);
      }
      this.input.outbox.markDelivered(
        input.pendingAlert.eventId,
        input.trustedNow.toISOString(),
      );
    } catch {
      const retryDelayMilliseconds = Math.min(
        30_000 * 2 ** Math.min(input.pendingAlert.attemptCount, 7),
        MAXIMUM_RETRY_DELAY_MILLISECONDS,
      );
      this.input.outbox.markDeliveryFailed(
        input.pendingAlert.eventId,
        new Date(input.trustedNow.getTime() + retryDelayMilliseconds).toISOString(),
      );
    }
  }
}
