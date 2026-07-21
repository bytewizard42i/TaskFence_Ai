export interface RunTerminalOutcome {
  outcomeKind: "success" | "halted";
  statusLabel: string;
  title: string;
  explanation: string;
  aiCommentary: string;
}

interface BuildRunTerminalOutcomeInput {
  runStatus: string;
  allRunEventsHaveBeenPresented: boolean;
  taskName: string;
  runSource: "real-local-broker" | "scripted-fallback";
  primaryDecisionKind: "allow" | "deny" | "ask-human" | null;
  primaryDecisionHumanReason: string | null;
  finalEventExplanation: string | null;
  signedReceiptWasVerified: boolean;
}

/**
 * Converts protocol-level run evidence into one unmistakable human outcome.
 *
 * The optional parameter-breach demonstration is deliberately not inspected
 * here. TaskFence may deny that extra request while still completing the
 * user's authorized task, so the authoritative primary run status determines
 * whether the final result is success or halted.
 */
export function buildRunTerminalOutcome(
  input: BuildRunTerminalOutcomeInput,
): RunTerminalOutcome | null {
  if (!input.allRunEventsHaveBeenPresented) {
    return null;
  }

  if (input.runStatus === "complete") {
    const explanation =
      input.runSource === "real-local-broker" &&
      input.signedReceiptWasVerified
        ? "TaskFence allowed the authorized action, the provider completed it, and the signed proof receipt verified."
        : `The ${input.taskName} scripted provider preview completed inside the boundaries you selected. No real-world transaction occurred.`;

    return {
      outcomeKind: "success",
      statusLabel: "TASK COMPLETED",
      title: "Congratulations, your task went through.",
      explanation,
      aiCommentary: `Congratulations, your task went through. ${explanation}`,
    };
  }

  if (input.runStatus !== "denied" && input.runStatus !== "failed") {
    return null;
  }

  const verifiedHaltReason =
    input.primaryDecisionKind !== null && input.primaryDecisionKind !== "allow"
      ? input.primaryDecisionHumanReason
      : input.finalEventExplanation;
  const explanation =
    verifiedHaltReason?.trim() ||
    "TaskFence could not verify that the transaction could finish inside every active boundary.";

  return {
    outcomeKind: "halted",
    statusLabel: "TRANSACTION HALTED",
    title: "Your transaction was halted because:",
    explanation,
    aiCommentary:
      `Your transaction was halted. ${explanation} ` +
      "No unverified action was reported as a successful TaskFence transaction.",
  };
}
