export interface PublicDemoSecurityAlertConfiguration {
  webhookUrl: string | null;
  webhookHmacSecret: string | null;
  pollingIntervalMilliseconds: number;
  maximumEventsPerDeliveryBatch: number;
}

type SecurityAlertEnvironment = Record<string, string | undefined>;

export function readPublicDemoSecurityAlertConfiguration(
  environment: SecurityAlertEnvironment = process.env,
): PublicDemoSecurityAlertConfiguration {
  const webhookUrl =
    environment.TASKFENCE_SECURITY_ALERT_WEBHOOK_URL?.trim() || null;
  const webhookHmacSecret =
    environment.TASKFENCE_SECURITY_ALERT_WEBHOOK_HMAC_SECRET?.trim() || null;

  if ((webhookUrl === null) !== (webhookHmacSecret === null)) {
    throw new Error(
      "TASKFENCE_SECURITY_ALERT_WEBHOOK_URL and TASKFENCE_SECURITY_ALERT_WEBHOOK_HMAC_SECRET must be configured together.",
    );
  }

  if (webhookUrl !== null) {
    const parsedWebhookUrl = new URL(webhookUrl);
    const privateHttpHostnames = new Set(["127.0.0.1", "localhost", "n8n"]);
    const transportIsAllowed =
      parsedWebhookUrl.protocol === "https:" ||
      (parsedWebhookUrl.protocol === "http:" &&
        privateHttpHostnames.has(parsedWebhookUrl.hostname));
    if (!transportIsAllowed) {
      throw new Error(
        "The security alert webhook must use HTTPS or an explicitly private local HTTP hostname.",
      );
    }
  }

  if (webhookHmacSecret !== null && webhookHmacSecret.length < 32) {
    throw new Error(
      "TASKFENCE_SECURITY_ALERT_WEBHOOK_HMAC_SECRET must contain at least 32 characters.",
    );
  }

  const pollingIntervalMilliseconds = Number(
    environment.TASKFENCE_SECURITY_ALERT_POLLING_MILLISECONDS ?? "15000",
  );
  if (
    !Number.isSafeInteger(pollingIntervalMilliseconds) ||
    pollingIntervalMilliseconds < 5_000 ||
    pollingIntervalMilliseconds > 300_000
  ) {
    throw new Error(
      "TASKFENCE_SECURITY_ALERT_POLLING_MILLISECONDS must be an integer from 5000 through 300000.",
    );
  }

  return {
    webhookUrl,
    webhookHmacSecret,
    pollingIntervalMilliseconds,
    maximumEventsPerDeliveryBatch: 10,
  };
}
