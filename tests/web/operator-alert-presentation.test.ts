import { describe, expect, test } from "bun:test";
import {
  illustrativeOperatorEmailAlert,
  operatorEmailAlertTriggerLabels,
  operatorEmailAlertTriggerTypes,
} from "../../apps/web/lib/operator-alert-presentation";

describe("TaskFence operator email alert presentation", () => {
  test("lists every approved broker event that can reach the email workflow", () => {
    expect(operatorEmailAlertTriggerTypes).toHaveLength(9);
    expect(operatorEmailAlertTriggerLabels).toHaveLength(
      operatorEmailAlertTriggerTypes.length,
    );
    expect(operatorEmailAlertTriggerTypes).toContain(
      "verified-client-milestone-reached",
    );
    expect(operatorEmailAlertTriggerTypes).toContain("circuit-breaker-opened");
  });

  test("labels the public readout as illustrative instead of claiming delivery", () => {
    expect(illustrativeOperatorEmailAlert.truthLabel).toContain(
      "THIS PANEL DID NOT SEND AN EMAIL",
    );
    expect(illustrativeOperatorEmailAlert.recommendedAction).toContain(
      "not proof of an attack",
    );
    expect(illustrativeOperatorEmailAlert.technicalRecord).toContainEqual([
      "Event type",
      "verified-client-milestone-reached",
    ]);
  });
});
