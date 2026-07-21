import { describe, expect, test } from "bun:test";
import { createBrokerHealthPayload } from "../../apps/broker/src/health/create-broker-health-payload";

describe("TaskFence public broker health payload", () => {
  test("reports liveness and safety state without making a provider-mode claim", () => {
    const healthPayload = createBrokerHealthPayload({
      publicDemoEnabled: true,
      publicDemoCircuitBreakerOpen: false,
    });

    expect(healthPayload).toMatchObject({
      service: "taskfence-broker",
      status: "ok",
      serviceProfile: "taskfence-enforcement-gateway",
      providerProvenance: "reported-per-run",
      publicDemoEnabled: true,
      publicDemoCircuitBreakerOpen: false,
      persistentSafetyStore: "available",
    });
    expect(healthPayload.truthLabel).toBe(
      "TASKFENCE GATEWAY ONLINE - PROVIDER PROVENANCE IS REPORTED PER RUN",
    );
    expect("mode" in healthPayload).toBe(false);
    expect(JSON.stringify(healthPayload)).not.toContain("simulated providers");
  });
});
