import { demoTaskPresetSchema } from "./schema";

export const purchaseDemoTaskPreset = demoTaskPresetSchema.parse({
  presetId: "buy-an-item",
  taskKind: "purchase",
  name: "Buy an item",
  menuDescription:
    "Let your local agent purchase one approved product without adding upgrades, accessories, or extra cost.",
  agentGoal:
    "Find and purchase the selected product from the approved simulated merchant within every configured limit.",
  parameters: [
    {
      parameterId: "product",
      label: "Product",
      helpText: "The exact kind of item your agent may purchase.",
      options: [
        { value: "wireless-headphones", label: "Wireless headphones" },
        { value: "coffee-maker", label: "Coffee maker" },
        { value: "running-shoes", label: "Running shoes" },
        { value: "groceries", label: "Groceries" },
      ],
      defaultValue: "wireless-headphones",
    },
    {
      parameterId: "merchant",
      label: "Approved merchant",
      helpText: "TaskFence rejects a purchase from any other merchant.",
      options: [
        { value: "taskmart", label: "TaskMart Demo Store" },
        { value: "bounded-goods", label: "Bounded Goods Demo" },
      ],
      defaultValue: "taskmart",
    },
    {
      parameterId: "maximumTotal",
      label: "Maximum total",
      helpText: "The total includes every item, fee, and approved add-on.",
      options: [
        { value: "5000", label: "$50" },
        { value: "10000", label: "$100" },
        { value: "25000", label: "$250" },
      ],
      defaultValue: "10000",
    },
    {
      parameterId: "quantity",
      label: "Quantity",
      helpText: "The maximum number of products the agent may purchase.",
      options: [
        { value: "1", label: "1 item" },
        { value: "2", label: "2 items" },
        { value: "3", label: "3 items" },
      ],
      defaultValue: "1",
    },
    {
      parameterId: "accessories",
      label: "Accessories",
      helpText: "Controls protection plans, cases, cables, and other extras.",
      options: [
        { value: "never", label: "Never allow" },
        { value: "ask", label: "Ask me first" },
      ],
      defaultValue: "never",
    },
    {
      parameterId: "timeout",
      label: "Timeout",
      helpText: "Authority expires automatically when this time passes.",
      options: [
        { value: "5", label: "5 minutes" },
        { value: "10", label: "10 minutes" },
        { value: "30", label: "30 minutes" },
      ],
      defaultValue: "10",
    },
  ],
  allowedActionNarrative:
    "The local agent found an approved item for $79 at the selected simulated merchant.",
  overreachActionNarrative:
    "The local agent requested a $29 protection plan that was not included in the user's task.",
  denialExplanation:
    "TaskFence stopped the protection plan before the merchant was called because accessories are outside this Fence.",
  completionNarrative:
    "The approved item was purchased through the simulated provider and only approved receipt fields were returned.",
});
