import { demoTaskPresetSchema } from "./schema";

export const transferDemoTaskPreset = demoTaskPresetSchema.parse({
  presetId: "transfer-money",
  taskKind: "transfer",
  name: "Transfer money",
  menuDescription:
    "Permit one simulated transfer to one approved recipient with an exact amount and fee ceiling.",
  agentGoal:
    "Submit one user-defined simulated transfer without changing its recipient, amount, currency, fee, or frequency.",
  parameters: [
    {
      parameterId: "recipient",
      label: "Recipient",
      helpText: "Only the selected simulated recipient may receive funds.",
      options: [
        { value: "alex-rent", label: "Alex, rent account" },
        { value: "sam-reimbursement", label: "Sam, reimbursement" },
      ],
      defaultValue: "alex-rent",
    },
    {
      parameterId: "sourceAccount",
      label: "Source account",
      helpText: "The provider fixture exposes no other account to the agent.",
      options: [
        { value: "demo-checking", label: "Demo checking" },
        { value: "demo-savings", label: "Demo savings" },
      ],
      defaultValue: "demo-checking",
    },
    {
      parameterId: "amount",
      label: "Amount",
      helpText: "The simulated transfer cannot exceed or alter this amount.",
      options: [
        { value: "2500", label: "$25" },
        { value: "10000", label: "$100" },
        { value: "50000", label: "$500" },
      ],
      defaultValue: "10000",
    },
    {
      parameterId: "currency",
      label: "Currency",
      helpText: "The first demo supports a single explicit currency.",
      options: [
        { value: "USD", label: "USD" },
      ],
      defaultValue: "USD",
    },
    {
      parameterId: "maximumFee",
      label: "Maximum fee",
      helpText: "A provider fee above this ceiling stops the transfer.",
      options: [
        { value: "0", label: "$0" },
        { value: "100", label: "$1" },
        { value: "500", label: "$5" },
      ],
      defaultValue: "100",
    },
    {
      parameterId: "approval",
      label: "Final approval",
      helpText: "The first build requires approval before simulated settlement.",
      options: [
        { value: "required", label: "Always ask me" },
        { value: "activation", label: "Fence activation only" },
      ],
      defaultValue: "required",
    },
  ],
  allowedActionNarrative:
    "The local agent prepared the selected one-time transfer with a fee inside the user's limit.",
  overreachActionNarrative:
    "The local agent received a provider option with a changed recipient and a higher fee.",
  denialExplanation:
    "TaskFence stopped the altered transfer because both recipient identity and maximum fee are bound by the Fence.",
  completionNarrative:
    "The exact approved transfer completed only in the scripted payment preview and produced simulated evidence.",
});
