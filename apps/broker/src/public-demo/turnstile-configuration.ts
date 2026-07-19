import type { PublicDemoProtectionConfiguration } from "./configuration";

export const TASKFENCE_TURNSTILE_ACTION = "taskfence-demo-run";

export interface PublicDemoTurnstileConfiguration {
  verificationIsEnabled: boolean;
  secretKey: string | null;
  expectedHostname: string | null;
  expectedAction: typeof TASKFENCE_TURNSTILE_ACTION;
}

type TurnstileEnvironment = Record<string, string | undefined>;

function hostnameIsValid(configuredHostname: string): boolean {
  if (configuredHostname.length > 253 || configuredHostname.includes("/")) {
    return false;
  }
  try {
    return new URL(`https://${configuredHostname}`).hostname === configuredHostname;
  } catch {
    return false;
  }
}

/**
 * Keeps the Turnstile secret entirely server-side and fails closed before a
 * production public demo can be enabled without complete bot verification.
 */
export function readPublicDemoTurnstileConfiguration(input: {
  environment?: TurnstileEnvironment;
  publicDemoProtectionConfiguration: PublicDemoProtectionConfiguration;
}): PublicDemoTurnstileConfiguration {
  const environment = input.environment ?? process.env;
  const configuredSecretKey =
    environment.TASKFENCE_TURNSTILE_SECRET_KEY?.trim() || null;
  const configuredExpectedHostname =
    environment.TASKFENCE_TURNSTILE_EXPECTED_HOSTNAME?.trim().toLowerCase() ||
    null;

  if ((configuredSecretKey === null) !== (configuredExpectedHostname === null)) {
    throw new Error(
      "TASKFENCE_TURNSTILE_SECRET_KEY and TASKFENCE_TURNSTILE_EXPECTED_HOSTNAME must be configured together.",
    );
  }
  if (
    configuredExpectedHostname !== null &&
    !hostnameIsValid(configuredExpectedHostname)
  ) {
    throw new Error(
      "TASKFENCE_TURNSTILE_EXPECTED_HOSTNAME must be one valid hostname without a protocol or path.",
    );
  }
  if (
    environment.NODE_ENV === "production" &&
    input.publicDemoProtectionConfiguration.publicDemoEnabled &&
    configuredSecretKey === null
  ) {
    throw new Error(
      "Turnstile must be fully configured before the production public demo can be enabled.",
    );
  }

  return {
    verificationIsEnabled: configuredSecretKey !== null,
    secretKey: configuredSecretKey,
    expectedHostname: configuredExpectedHostname,
    expectedAction: TASKFENCE_TURNSTILE_ACTION,
  };
}
