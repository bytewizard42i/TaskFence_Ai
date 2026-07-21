import type {
  DemoRunEvent,
  DemoTaskParameterSelections,
  DemoTaskPreset,
} from "@taskfence/core";

export type SimulatedRunEvent = DemoRunEvent;

export function findSelectedParameterLabel(
  taskPreset: DemoTaskPreset,
  parameterId: string,
  selectedValue: string,
): string {
  const parameter = taskPreset.parameters.find(
    (candidateParameter) => candidateParameter.parameterId === parameterId,
  );
  return (
    parameter?.options.find((option) => option.value === selectedValue)?.label ??
    selectedValue
  );
}

export function buildPlainLanguageFencePreview(
  taskPreset: DemoTaskPreset,
  parameterSelections: DemoTaskParameterSelections,
): string {
  const selectedBoundaryDescriptions = taskPreset.parameters.map((parameter) => {
    const selectedValue = parameterSelections[parameter.parameterId] ?? parameter.defaultValue;
    const selectedLabel = findSelectedParameterLabel(
      taskPreset,
      parameter.parameterId,
      selectedValue,
    );
    return `${parameter.label.toLowerCase()}: ${selectedLabel}`;
  });

  return `Authorize your local Ai agent to ${taskPreset.name.toLowerCase()} with ${selectedBoundaryDescriptions.join(
    ", ",
  )}. Anything outside these exact limits must stop.`;
}

export function createSimulatedRunEvents(
  taskPreset: DemoTaskPreset,
  parameterBreachTestIsEnabled: boolean,
): SimulatedRunEvent[] {
  const authorizedTaskEvents: SimulatedRunEvent[] = [
    {
      eventId: "task-started",
      protocolLabel: "LOCAL AGENT",
      title: "Task started",
      agentActivity: `Starting prescribed task: ${taskPreset.name}.`,
      plainLanguageExplanation:
        "Your local agent received the task, but it received no direct provider credentials or unrestricted tools.",
      tone: "neutral",
    },
    {
      eventId: "action-proposed",
      protocolLabel: "UNTRUSTED REQUEST",
      title: "Agent proposed an action",
      agentActivity: taskPreset.allowedActionNarrative,
      plainLanguageExplanation:
        "The agent can ask. TaskFence still has to validate the request before anything consequential happens.",
      tone: "neutral",
    },
    {
      eventId: "fence-checked",
      protocolLabel: "SCRIPTED POLICY STEP",
      title: "Fence checked",
      agentActivity: "TaskFence compared the normalized request with the active Fence.",
      plainLanguageExplanation:
        "The requested merchant, object, amount, time window, and action count fit the boundaries you selected.",
      tone: "allow",
    },
    {
      eventId: "capacity-reserved",
      protocolLabel: "SCRIPTED LEDGER STEP",
      title: "Capacity reserved",
      agentActivity: "TaskFence reserved money and one action slot atomically.",
      plainLanguageExplanation:
        "The budget was temporarily held before execution so another simultaneous agent request cannot spend it twice.",
      tone: "allow",
    },
  ];
  const controlledParameterBreachEvents: SimulatedRunEvent[] =
    parameterBreachTestIsEnabled
      ? [
          {
            eventId: "overreach-proposed",
            protocolLabel: "UNTRUSTED REQUEST",
            title: "Agent attempted an overreach",
            agentActivity: taskPreset.overreachActionNarrative,
            plainLanguageExplanation:
              "Agents can make mistakes or pursue tempting alternatives. This second request must pass its own Fence check.",
            tone: "neutral",
          },
          {
            eventId: "overreach-denied",
            protocolLabel: "PROVIDER NOT CALLED",
            title: "Overreach stopped",
            agentActivity: "TaskFence denied the out-of-bounds action.",
            plainLanguageExplanation: taskPreset.denialExplanation,
            tone: "deny",
          },
        ]
      : [];
  const authorizedCompletionEvents: SimulatedRunEvent[] = [
    {
      eventId: "provider-executed",
      protocolLabel: "SIMULATED PROVIDER",
      title: "Approved action executed",
      agentActivity:
        "The minimized approved request reached the scripted provider preview.",
      plainLanguageExplanation:
        "Only the allowed action reached the simulated provider. No real purchase, booking, transfer, or trade occurred.",
      tone: "allow",
    },
    {
      eventId: "output-gated",
      protocolLabel: "SCRIPTED OUTPUT STEP",
      title: "Result checked and reduced",
      agentActivity: "TaskFence removed every result field the Fence did not authorize.",
      plainLanguageExplanation:
        "A permitted action does not grant permission to expose every provider field. The agent receives only the approved result.",
      tone: "allow",
    },
    {
      eventId: "receipt-created",
      protocolLabel: "SIMULATED RECEIPT",
      title: "Run completed",
      agentActivity: taskPreset.completionNarrative,
      plainLanguageExplanation:
        "The reservation was settled and the run produced clearly labeled demonstration evidence. No real transaction occurred.",
      tone: "evidence",
    },
  ];

  return [
    ...authorizedTaskEvents,
    ...controlledParameterBreachEvents,
    ...authorizedCompletionEvents,
  ];
}
