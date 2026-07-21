import { demoTaskPresetSchema } from "./schema";

export const flightDemoTaskPreset = demoTaskPresetSchema.parse({
  presetId: "book-a-flight",
  taskKind: "flight",
  name: "Book a flight",
  menuDescription:
    "Authorize an exact route, cabin, airline set, schedule window, and maximum simulated fare.",
  agentGoal:
    "Find and book a flight matching the selected route and travel restrictions through the simulated airline provider.",
  parameters: [
    {
      parameterId: "origin",
      label: "Origin",
      helpText: "The flight must depart from this airport.",
      options: [
        { value: "phl", label: "Philadelphia (PHL)" },
        { value: "ewr", label: "Newark (EWR)" },
        { value: "jfk", label: "New York (JFK)" },
      ],
      defaultValue: "phl",
    },
    {
      parameterId: "destination",
      label: "Destination",
      helpText: "The agent cannot substitute a nearby destination.",
      options: [
        { value: "sfo", label: "San Francisco (SFO)" },
        { value: "las", label: "Las Vegas (LAS)" },
        { value: "mia", label: "Miami (MIA)" },
      ],
      defaultValue: "sfo",
    },
    {
      parameterId: "travelDate",
      label: "Travel date",
      helpText: "A prescribed demo date keeps the provider fixture deterministic.",
      options: [
        { value: "2026-08-14", label: "August 14, 2026" },
        { value: "2026-08-15", label: "August 15, 2026" },
      ],
      defaultValue: "2026-08-14",
    },
    {
      parameterId: "cabin",
      label: "Cabin",
      helpText: "TaskFence rejects an unapproved cabin upgrade.",
      options: [
        { value: "economy", label: "Economy" },
        { value: "premium-economy", label: "Premium economy" },
      ],
      defaultValue: "economy",
    },
    {
      parameterId: "maximumFare",
      label: "Maximum fare",
      helpText: "The booking total cannot exceed this amount.",
      options: [
        { value: "30000", label: "$300" },
        { value: "50000", label: "$500" },
        { value: "75000", label: "$750" },
      ],
      defaultValue: "50000",
    },
    {
      parameterId: "stops",
      label: "Stops",
      helpText: "The itinerary cannot add more connections than selected.",
      options: [
        { value: "nonstop", label: "Nonstop only" },
        { value: "one-stop", label: "At most one stop" },
      ],
      defaultValue: "nonstop",
    },
  ],
  allowedActionNarrative:
    "The local agent found an economy flight on the selected route for $428 through an approved fixture airline.",
  overreachActionNarrative:
    "The local agent requested a first-class upgrade that exceeded the selected cabin and fare limits.",
  denialExplanation:
    "TaskFence denied the upgrade before the simulated airline was called because the user authorized economy only.",
  completionNarrative:
    "The compliant itinerary completed in the scripted airline preview and returned a sanitized demonstration confirmation.",
});
