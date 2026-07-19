import type { PublicDemoProtectionConfiguration } from "./configuration";

export const TASKFENCE_TURNSTILE_ACTION = "taskfence-demo-run";

export interface PublicDemoTurnstileConfiguration {
  verificationIsEnabled: boolean;
  secretKey: string | null;
  expectedHostnames: readonly string[] | null;
  expectedAction: typeof TASKFENCE_TURNSTILE_ACTION;
}

type TurnstileEnvironment = Record<string, string | undefined>;

function hostnameIsValid(configuredHostname: string): boolean {
  if (
    configuredHostname.length > 253 ||
    configuredHostname.includes("/") ||
    configuredHostname.includes(":") ||
    configuredHostname.includes("*") ||
    /\s/.test(configuredHostname)
  ) {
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
  const configuredExpectedHostnamesText =
    environment.TASKFENCE_TURNSTILE_EXPECTED_HOSTNAMES?.trim() || null;
  const configuredExpectedHostnames =
    configuredExpectedHostnamesText === null
      ? null
      : [
          ...new Set(
            configuredExpectedHostnamesText
              .split(",")
              .map((hostname) => hostname.trim().toLowerCase())
              .filter(Boolean),
          ),
        ];

  if ((configuredSecretKey === null) !== (configuredExpectedHostnames === null)) {
    throw new Error(
      "TASKFENCE_TURNSTILE_SECRET_KEY and TASKFENCE_TURNSTILE_EXPECTED_HOSTNAMES must be configured together.",
    );
  }
  if (
    configuredExpectedHostnames !== null &&
    (configuredExpectedHostnames.length < 1 ||
      configuredExpectedHostnames.length > 10 ||
      configuredExpectedHostnames.some(
        (configuredHostname) => !hostnameIsValid(configuredHostname),
      ))
  ) {
    throw new Error(
      "TASKFENCE_TURNSTILE_EXPECTED_HOSTNAMES must contain 1 to 10 comma-separated hostnames without protocols, wildcards, ports, or paths.",
    );
  }
  if (
    environment.NODE_ENV === "production" &&
    input.publicDemoProtectionConfiguration.publicDemoEnabled &&
    (configuredSecretKey === null || configuredExpectedHostnames === null)
  ) {
    throw new Error(
      "Turnstile must be fully configured before the production public demo can be enabled.",
    );
  }

  return {
    verificationIsEnabled: configuredSecretKey !== null,
    secretKey: configuredSecretKey,
    expectedHostnames: configuredExpectedHostnames,
    expectedAction: TASKFENCE_TURNSTILE_ACTION,
  };
}
