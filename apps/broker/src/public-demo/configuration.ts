export interface PublicDemoProtectionConfiguration {
  publicDemoEnabled: boolean;
  requireExactBrowserOrigin: boolean;
  maximumRequestBodyBytes: number;
  maximumRequestsPerClientWindow: number;
  clientWindowMilliseconds: number;
  maximumConcurrentRequests: number;
  maximumRequestsPerUtcDay: number;
  maximumTrackedClientBuckets: number;
  clientFingerprintHmacSecret: string | null;
  uniqueClientMilestoneThresholds: readonly number[];
  dailyBudgetDatabasePath: string | null;
  warningEventsBeforeCircuitTrip: number;
  warningWindowMilliseconds: number;
}

function readUniqueClientMilestoneThresholds(input: {
  environment: PublicDemoEnvironment;
  maximumTrackedClientBuckets: number;
}): readonly number[] {
  const configuredValue =
    input.environment.TASKFENCE_UNIQUE_CLIENT_MILESTONE_THRESHOLDS?.trim();
  if (configuredValue === undefined || configuredValue.length === 0) {
    return [];
  }

  const thresholdParts = configuredValue.split(",");
  if (
    thresholdParts.length > 20 ||
    thresholdParts.some((part) => part.trim() === "")
  ) {
    throw new Error(
      "TASKFENCE_UNIQUE_CLIENT_MILESTONE_THRESHOLDS must contain 1 through 20 comma-separated integers.",
    );
  }

  const uniqueThresholds = new Set<number>();
  for (const thresholdPart of thresholdParts) {
    const parsedThreshold = Number(thresholdPart.trim());
    if (
      !Number.isSafeInteger(parsedThreshold) ||
      parsedThreshold < 1 ||
      parsedThreshold > input.maximumTrackedClientBuckets
    ) {
      throw new Error(
        `TASKFENCE_UNIQUE_CLIENT_MILESTONE_THRESHOLDS values must be integers from 1 through ${input.maximumTrackedClientBuckets}.`,
      );
    }
    uniqueThresholds.add(parsedThreshold);
  }

  return [...uniqueThresholds].sort(
    (firstThreshold, secondThreshold) => firstThreshold - secondThreshold,
  );
}

type PublicDemoEnvironment = Record<string, string | undefined>;

function readBooleanEnvironmentValue(input: {
  environment: PublicDemoEnvironment;
  variableName: string;
  defaultValue: boolean;
}): boolean {
  const configuredValue = input.environment[input.variableName]?.trim();
  if (configuredValue === undefined || configuredValue.length === 0) {
    return input.defaultValue;
  }
  if (configuredValue === "true") {
    return true;
  }
  if (configuredValue === "false") {
    return false;
  }
  throw new Error(`${input.variableName} must be true or false.`);
}

function readBoundedIntegerEnvironmentValue(input: {
  environment: PublicDemoEnvironment;
  variableName: string;
  defaultValue: number;
  minimumValue: number;
  maximumValue: number;
}): number {
  const configuredValue = input.environment[input.variableName]?.trim();
  if (configuredValue === undefined || configuredValue.length === 0) {
    return input.defaultValue;
  }

  const parsedValue = Number(configuredValue);
  if (
    !Number.isSafeInteger(parsedValue) ||
    parsedValue < input.minimumValue ||
    parsedValue > input.maximumValue
  ) {
    throw new Error(
      `${input.variableName} must be an integer from ${input.minimumValue} through ${input.maximumValue}.`,
    );
  }
  return parsedValue;
}

/**
 * Reads the public-demo safety envelope once during broker startup.
 *
 * Production defaults fail closed: the paid public path is off and an exact
 * browser Origin is required. Local development remains convenient unless the
 * operator explicitly turns the demo off.
 */
export function readPublicDemoProtectionConfiguration(
  environment: PublicDemoEnvironment = process.env,
): PublicDemoProtectionConfiguration {
  const productionModeIsActive = environment.NODE_ENV === "production";
  const configuredPublicDemoEnabled = readBooleanEnvironmentValue({
    environment,
    variableName: "TASKFENCE_PUBLIC_DEMO_ENABLED",
    defaultValue: !productionModeIsActive,
  });
  const configuredDailyBudgetDatabasePath =
    environment.TASKFENCE_PUBLIC_DEMO_BUDGET_DATABASE_PATH?.trim() || null;
  const maximumTrackedClientBuckets = readBoundedIntegerEnvironmentValue({
    environment,
    variableName: "TASKFENCE_MAXIMUM_TRACKED_CLIENT_BUCKETS",
    defaultValue: 5_000,
    minimumValue: 100,
    maximumValue: 100_000,
  });
  const uniqueClientMilestoneThresholds =
    readUniqueClientMilestoneThresholds({
      environment,
      maximumTrackedClientBuckets,
    });
  const clientFingerprintHmacSecret =
    environment.TASKFENCE_CLIENT_FINGERPRINT_HMAC_SECRET?.trim() || null;

  if (
    productionModeIsActive &&
    configuredPublicDemoEnabled &&
    configuredDailyBudgetDatabasePath === null
  ) {
    throw new Error(
      "TASKFENCE_PUBLIC_DEMO_BUDGET_DATABASE_PATH is required before the production public demo can be enabled.",
    );
  }

  if (
    uniqueClientMilestoneThresholds.length > 0 &&
    (clientFingerprintHmacSecret === null ||
      clientFingerprintHmacSecret.length < 32)
  ) {
    throw new Error(
      "TASKFENCE_CLIENT_FINGERPRINT_HMAC_SECRET must contain at least 32 characters when unique-client milestones are enabled.",
    );
  }

  return {
    publicDemoEnabled: configuredPublicDemoEnabled,
    requireExactBrowserOrigin: readBooleanEnvironmentValue({
      environment,
      variableName: "TASKFENCE_REQUIRE_EXACT_BROWSER_ORIGIN",
      defaultValue: productionModeIsActive,
    }),
    maximumRequestBodyBytes: readBoundedIntegerEnvironmentValue({
      environment,
      variableName: "TASKFENCE_MAXIMUM_REQUEST_BODY_BYTES",
      defaultValue: 16_384,
      minimumValue: 512,
      maximumValue: 65_536,
    }),
    maximumRequestsPerClientWindow: readBoundedIntegerEnvironmentValue({
      environment,
      variableName: "TASKFENCE_MAXIMUM_REQUESTS_PER_CLIENT_WINDOW",
      defaultValue: 10,
      minimumValue: 1,
      maximumValue: 100,
    }),
    clientWindowMilliseconds: readBoundedIntegerEnvironmentValue({
      environment,
      variableName: "TASKFENCE_CLIENT_WINDOW_MILLISECONDS",
      defaultValue: 3_600_000,
      minimumValue: 10_000,
      maximumValue: 86_400_000,
    }),
    maximumConcurrentRequests: readBoundedIntegerEnvironmentValue({
      environment,
      variableName: "TASKFENCE_MAXIMUM_CONCURRENT_REQUESTS",
      defaultValue: 3,
      minimumValue: 1,
      maximumValue: 20,
    }),
    maximumRequestsPerUtcDay: readBoundedIntegerEnvironmentValue({
      environment,
      variableName: "TASKFENCE_MAXIMUM_REQUESTS_PER_UTC_DAY",
      defaultValue: productionModeIsActive ? 50 : 1_000,
      minimumValue: 1,
      maximumValue: 100_000,
    }),
    maximumTrackedClientBuckets,
    clientFingerprintHmacSecret,
    uniqueClientMilestoneThresholds,
    dailyBudgetDatabasePath: configuredDailyBudgetDatabasePath,
    warningEventsBeforeCircuitTrip: readBoundedIntegerEnvironmentValue({
      environment,
      variableName: "TASKFENCE_WARNING_EVENTS_BEFORE_CIRCUIT_TRIP",
      defaultValue: 20,
      minimumValue: 3,
      maximumValue: 1_000,
    }),
    warningWindowMilliseconds: readBoundedIntegerEnvironmentValue({
      environment,
      variableName: "TASKFENCE_WARNING_WINDOW_MILLISECONDS",
      defaultValue: 600_000,
      minimumValue: 10_000,
      maximumValue: 86_400_000,
    }),
  };
}
