export interface PublicDemoProtectionConfiguration {
  publicDemoEnabled: boolean;
  requireExactBrowserOrigin: boolean;
  maximumRequestBodyBytes: number;
  maximumRequestsPerClientWindow: number;
  clientWindowMilliseconds: number;
  maximumConcurrentRequests: number;
  maximumRequestsPerUtcDay: number;
  maximumTrackedClientBuckets: number;
  dailyBudgetDatabasePath: string | null;
  warningEventsBeforeCircuitTrip: number;
  warningWindowMilliseconds: number;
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

  if (
    productionModeIsActive &&
    configuredPublicDemoEnabled &&
    configuredDailyBudgetDatabasePath === null
  ) {
    throw new Error(
      "TASKFENCE_PUBLIC_DEMO_BUDGET_DATABASE_PATH is required before the production public demo can be enabled.",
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
    maximumTrackedClientBuckets: readBoundedIntegerEnvironmentValue({
      environment,
      variableName: "TASKFENCE_MAXIMUM_TRACKED_CLIENT_BUCKETS",
      defaultValue: 5_000,
      minimumValue: 100,
      maximumValue: 100_000,
    }),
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
