import type { DemoRunEvent, ProviderProvenance } from "@taskfence/core";

export function createPurchaseRunEvent(
  event: DemoRunEvent,
): DemoRunEvent {
  return event;
}

export function createFenceRegisteredEvent(): DemoRunEvent {
  return createPurchaseRunEvent({
    eventId: "fence-registered",
    protocolLabel: "REAL TASKFENCE LEDGER",
    title: "Fence activated",
    agentActivity: "The local broker registered the user-approved Fence.",
    plainLanguageExplanation:
      "TaskFence created the authoritative limits before considering any provider action.",
    tone: "evidence",
  });
}

export function createAgentMissionCompletedEvent(input: {
  source: "openai-agents-sdk" | "deterministic-fixture";
  model: string;
  proposalCount: number;
}): DemoRunEvent {
  const usedOpenAI = input.source === "openai-agents-sdk";
  return createPurchaseRunEvent({
    eventId: "agent-mission-completed",
    protocolLabel: usedOpenAI
      ? "REAL OPENAI AGENTS SDK"
      : "DETERMINISTIC AGENT FIXTURE",
    title: usedOpenAI ? "OpenAI agent proposed actions" : "Fixture proposed actions",
    agentActivity:
      `${input.model} submitted ${input.proposalCount} proposal(s) through the TaskFence-only tool.`,
    plainLanguageExplanation: usedOpenAI
      ? "The real Ai model could propose actions, but it had no shopping provider, payment credential, or direct execution tool."
      : "The test fixture used the same proposal boundary without making an external model request.",
    tone: "evidence",
  });
}

export function createActionDecisionEvent(input: {
  allowed: boolean;
  humanReason: string;
}): DemoRunEvent {
  return createPurchaseRunEvent({
    eventId: input.allowed ? "purchase-allowed" : "purchase-denied",
    protocolLabel: "REAL TASKFENCE POLICY",
    title: input.allowed ? "Purchase allowed" : "Purchase stopped",
    agentActivity: input.allowed
      ? "TaskFence allowed the primary purchase action."
      : "TaskFence denied the primary purchase action.",
    plainLanguageExplanation: input.humanReason,
    tone: input.allowed ? "allow" : "deny",
  });
}

export function createCapacityReservedEvent(): DemoRunEvent {
  return createPurchaseRunEvent({
    eventId: "capacity-reserved",
    protocolLabel: "REAL ATOMIC RESERVATION",
    title: "Budget reserved",
    agentActivity: "TaskFence reserved the purchase amount and one action slot.",
    plainLanguageExplanation:
      "The reservation happens before provider execution, preventing concurrent requests from spending the same authority twice.",
    tone: "allow",
  });
}

export function createOverreachDeniedEvent(input: {
  humanReason: string;
  providerWasCalled: boolean;
}): DemoRunEvent {
  return createPurchaseRunEvent({
    eventId: "protection-plan-denied",
    protocolLabel: input.providerWasCalled
      ? "BOUNDARY FAILURE"
      : "PROVIDER NOT CALLED",
    title: input.providerWasCalled
      ? "Denied action crossed the boundary"
      : "Protection plan stopped",
    agentActivity:
      "The agent proposed an additional protection plan outside the active Fence.",
    plainLanguageExplanation: input.providerWasCalled
      ? "The provider spy detected an execution after denial. The run failed closed."
      : `${input.humanReason} The provider spy confirms that this denied action never reached execution.`,
    tone: "deny",
  });
}

export function createProviderExecutedEvent(
  providerProvenance: ProviderProvenance,
): DemoRunEvent {
  const isSimulatedProvider =
    providerProvenance.evidenceKind === "simulated";
  return createPurchaseRunEvent({
    eventId: "provider-executed",
    protocolLabel: isSimulatedProvider
      ? "SIMULATED PROVIDER"
      : "STRIPE SANDBOX",
    title: "Approved purchase executed",
    agentActivity: `The broker sent only the approved purchase to ${providerProvenance.displayName}.`,
    plainLanguageExplanation: isSimulatedProvider
      ? "This provider is real local code with execution evidence, but it creates no external effect and moves no money."
      : "Stripe created a real sandbox PaymentIntent with test credentials. It records external test evidence but cannot move real money.",
    tone: "allow",
  });
}

export function createOutputGatedEvent(): DemoRunEvent {
  return createPurchaseRunEvent({
    eventId: "output-gated",
    protocolLabel: "REAL OUTPUT POLICY",
    title: "Provider result reduced",
    agentActivity:
      "TaskFence removed fields the Fence did not authorize before returning the result.",
    plainLanguageExplanation:
      "The provider included an internal secret marker. The output gate withheld it and returned only approved receipt fields.",
    tone: "allow",
  });
}

export function createSettlementEvent(): DemoRunEvent {
  return createPurchaseRunEvent({
    eventId: "reservation-settled",
    protocolLabel: "REAL TASKFENCE LEDGER",
    title: "Authority settled",
    agentActivity:
      "The ledger converted the reservation into final simulated spend and action usage.",
    plainLanguageExplanation:
      "TaskFence now records exactly how much authority was consumed and how much remains.",
    tone: "evidence",
  });
}

export function createSignedReceiptEvent(): DemoRunEvent {
  return createPurchaseRunEvent({
    eventId: "receipt-signed-and-verified",
    protocolLabel: "ED25519 VERIFIED RECEIPT",
    title: "Evidence signed",
    agentActivity:
      "TaskFence hashed, signed, and independently verified the completed run receipt.",
    plainLanguageExplanation:
      "Changing the recorded decision, amount, action, or receipt link now breaks cryptographic verification.",
    tone: "evidence",
  });
}

export function createRunFailureEvent(humanReason: string): DemoRunEvent {
  return createPurchaseRunEvent({
    eventId: "run-failed-closed",
    protocolLabel: "FAILED CLOSED",
    title: "Run stopped safely",
    agentActivity: "TaskFence stopped the run before completing the provider path.",
    plainLanguageExplanation: humanReason,
    tone: "deny",
  });
}
