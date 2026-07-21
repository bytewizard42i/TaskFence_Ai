export interface BrokerHealthPayloadInput {
  publicDemoEnabled: boolean;
  publicDemoCircuitBreakerOpen: boolean;
}

/**
 * Builds the public broker health record without claiming which provider a
 * future request will use. The broker can serve deterministic previews and a
 * credentialed sandbox composition at the same time, so provider provenance
 * belongs to each completed run and receipt rather than this liveness route.
 */
export function createBrokerHealthPayload(
  input: BrokerHealthPayloadInput,
) {
  return {
    service: "taskfence-broker",
    status: "ok",
    serviceProfile: "taskfence-enforcement-gateway",
    truthLabel:
      "TASKFENCE GATEWAY ONLINE - PROVIDER PROVENANCE IS REPORTED PER RUN",
    providerProvenance: "reported-per-run",
    publicDemoEnabled: input.publicDemoEnabled,
    publicDemoCircuitBreakerOpen:
      input.publicDemoCircuitBreakerOpen,
    persistentSafetyStore: "available",
  } as const;
}
