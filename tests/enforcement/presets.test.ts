import { describe, expect, test } from "bun:test";
import {
  DEMO_TASK_PRESETS,
  createDefaultTaskParameterSelections,
  demoTaskPresetSchema,
} from "@taskfence/core";

describe("TaskFence prescribed demo tasks", () => {
  test("defines the four headline local-agent tasks", () => {
    expect(DEMO_TASK_PRESETS.map((preset) => preset.presetId)).toEqual([
      "buy-an-item",
      "book-a-flight",
      "transfer-money",
      "buy-a-stock",
    ]);
  });

  test("keeps every preset and default dropdown selection schema-valid", () => {
    for (const taskPreset of DEMO_TASK_PRESETS) {
      expect(demoTaskPresetSchema.safeParse(taskPreset).success).toBe(true);

      const defaultSelections = createDefaultTaskParameterSelections(taskPreset);
      for (const taskParameter of taskPreset.parameters) {
        expect(defaultSelections[taskParameter.parameterId]).toBe(
          taskParameter.defaultValue,
        );
        expect(
          taskParameter.options.some(
            (option) => option.value === taskParameter.defaultValue,
          ),
        ).toBe(true);
      }
    }
  });

  test("uses unique preset and parameter identifiers", () => {
    expect(new Set(DEMO_TASK_PRESETS.map((preset) => preset.presetId)).size).toBe(
      DEMO_TASK_PRESETS.length,
    );

    for (const taskPreset of DEMO_TASK_PRESETS) {
      const parameterIdentifiers = taskPreset.parameters.map(
        (parameter) => parameter.parameterId,
      );
      expect(new Set(parameterIdentifiers).size).toBe(parameterIdentifiers.length);
    }
  });
});
