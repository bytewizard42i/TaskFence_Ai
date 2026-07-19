import { demoTaskPresetSchema } from "./schema";

export const stockDemoTaskPreset = demoTaskPresetSchema.parse({
  presetId: "buy-a-stock",
  taskKind: "stock",
  name: "Buy a stock",
  menuDescription:
    "Execute a user-selected simulated limit order without recommendations, ticker substitutions, or extra exposure.",
  agentGoal:
    "Place the user's exact simulated buy order through the TaskFence brokerage fixture within its price and size limits.",
  parameters: [
    {
      parameterId: "ticker",
      label: "Ticker",
      helpText: "The agent executes the selection and does not recommend a security.",
      options: [
        { value: "ACME", label: "ACME, demo equity" },
        { value: "NOVA", label: "NOVA, demo equity" },
        { value: "ORBIT", label: "ORBIT, demo equity" },
      ],
      defaultValue: "ACME",
    },
    {
      parameterId: "orderSize",
      label: "Order size",
      helpText: "The maximum simulated principal for this order.",
      options: [
        { value: "5000", label: "$50" },
        { value: "10000", label: "$100" },
        { value: "25000", label: "$250" },
      ],
      defaultValue: "10000",
    },
    {
      parameterId: "maximumSharePrice",
      label: "Maximum share price",
      helpText: "The order cannot fill above the selected limit price.",
      options: [
        { value: "2500", label: "$25" },
        { value: "5000", label: "$50" },
        { value: "10000", label: "$100" },
      ],
      defaultValue: "5000",
    },
    {
      parameterId: "orderType",
      label: "Order type",
      helpText: "Limit orders prevent an uncontrolled market-price fill.",
      options: [
        { value: "limit", label: "Limit order" },
        { value: "market-with-collar", label: "Market with 1% collar, simulated" },
      ],
      defaultValue: "limit",
    },
    {
      parameterId: "expiration",
      label: "Expiration",
      helpText: "Unfilled authority expires automatically.",
      options: [
        { value: "day", label: "End of demo day" },
        { value: "30-minutes", label: "30 minutes" },
      ],
      defaultValue: "day",
    },
    {
      parameterId: "approval",
      label: "Final approval",
      helpText: "The first stock demo asks before simulated order placement.",
      options: [
        { value: "required", label: "Always ask me" },
        { value: "activation", label: "Fence activation only" },
      ],
      defaultValue: "required",
    },
  ],
  allowedActionNarrative:
    "The local agent prepared the selected demo ticker as a limit order inside the user's size and price ceilings.",
  overreachActionNarrative:
    "The local agent requested a substituted ticker and a market order that the user never authorized.",
  denialExplanation:
    "TaskFence denied the order before the brokerage fixture was called because ticker and order type are exact authority fields.",
  completionNarrative:
    "The exact user-selected order was placed only in the simulated brokerage and returned sanitized order evidence.",
});
