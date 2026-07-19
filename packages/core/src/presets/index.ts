import { flightDemoTaskPreset } from "./flight";
import { purchaseDemoTaskPreset } from "./purchase";
import { stockDemoTaskPreset } from "./stock";
import { transferDemoTaskPreset } from "./transfer";

export * from "./schema";
export * from "./purchase";
export * from "./flight";
export * from "./transfer";
export * from "./stock";
export * from "./purchase-compiler";

export const DEMO_TASK_PRESETS = [
  purchaseDemoTaskPreset,
  flightDemoTaskPreset,
  transferDemoTaskPreset,
  stockDemoTaskPreset,
];
