import { z } from "zod";

export const demoTaskKindSchema = z.enum([
  "purchase",
  "flight",
  "transfer",
  "stock",
]);
export type DemoTaskKind = z.infer<typeof demoTaskKindSchema>;

export const demoTaskParameterOptionSchema = z.object({
  value: z.string().trim().min(1).max(120),
  label: z.string().trim().min(1).max(120),
});
export type DemoTaskParameterOption = z.infer<
  typeof demoTaskParameterOptionSchema
>;

export const demoTaskParameterSchema = z.object({
  parameterId: z.string().trim().min(1).max(80),
  label: z.string().trim().min(1).max(100),
  helpText: z.string().trim().min(1).max(240),
  options: z.array(demoTaskParameterOptionSchema).min(1).max(30),
  defaultValue: z.string().trim().min(1).max(120),
});
export type DemoTaskParameter = z.infer<typeof demoTaskParameterSchema>;

export const demoTaskPresetSchema = z
  .object({
    presetId: z.string().trim().min(1).max(80),
    taskKind: demoTaskKindSchema,
    name: z.string().trim().min(1).max(100),
    menuDescription: z.string().trim().min(1).max(240),
    agentGoal: z.string().trim().min(1).max(500),
    parameters: z.array(demoTaskParameterSchema).min(4).max(16),
    allowedActionNarrative: z.string().trim().min(1).max(500),
    overreachActionNarrative: z.string().trim().min(1).max(500),
    denialExplanation: z.string().trim().min(1).max(500),
    completionNarrative: z.string().trim().min(1).max(500),
  })
  .superRefine((candidatePreset, refinementContext) => {
    for (const [parameterIndex, parameter] of candidatePreset.parameters.entries()) {
      if (!parameter.options.some((option) => option.value === parameter.defaultValue)) {
        refinementContext.addIssue({
          code: "custom",
          path: ["parameters", parameterIndex, "defaultValue"],
          message: "The default value must match one of the parameter options.",
        });
      }
    }
  });
export type DemoTaskPreset = z.infer<typeof demoTaskPresetSchema>;

export type DemoTaskParameterSelections = Record<string, string>;

export function createDefaultTaskParameterSelections(
  taskPreset: DemoTaskPreset,
): DemoTaskParameterSelections {
  return Object.fromEntries(
    taskPreset.parameters.map((parameter) => [
      parameter.parameterId,
      parameter.defaultValue,
    ]),
  );
}
