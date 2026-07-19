import { describe, expect, test } from "bun:test";
import { buildRunTerminalOutcome } from "../../apps/web/lib/run-terminal-outcome";

describe("TaskFence terminal outcome", () => {
  test("does not appear before the execution timeline reaches its end", () => {
    expect(
      buildRunTerminalOutcome({
        runStatus: "complete",
        allRunEventsHaveBeenPresented: false,
        taskName: "Buy an item",
        runSource: "real-local-broker",
        primaryDecisionKind: "allow",
        primaryDecisionHumanReason: "The action fits the Fence.",
        finalEventExplanation: "The signed receipt verified.",
        signedReceiptWasVerified: true,
      }),
    ).toBeNull();
  });

  test("reports success when the primary task completed despite a contained optional overreach", () => {
    const outcome = buildRunTerminalOutcome({
      runStatus: "complete",
      allRunEventsHaveBeenPresented: true,
      taskName: "Buy an item",
      runSource: "real-local-broker",
      primaryDecisionKind: "allow",
      primaryDecisionHumanReason: "The purchase fits the Fence.",
      finalEventExplanation:
        "An optional protection plan was denied, but the approved item completed.",
      signedReceiptWasVerified: true,
    });

    expect(outcome).toMatchObject({
      outcomeKind: "success",
      title: "Congratulations, your task went through.",
    });
    expect(outcome?.aiCommentary).toContain("signed proof receipt verified");
  });

  test("reports the authoritative policy reason when the primary transaction is denied", () => {
    const outcome = buildRunTerminalOutcome({
      runStatus: "denied",
      allRunEventsHaveBeenPresented: true,
      taskName: "Buy an item",
      runSource: "real-local-broker",
      primaryDecisionKind: "deny",
      primaryDecisionHumanReason:
        "The requested total exceeds the user's maximum spend.",
      finalEventExplanation: "The provider was not called.",
      signedReceiptWasVerified: false,
    });

    expect(outcome).toMatchObject({
      outcomeKind: "halted",
      title: "Your transaction was halted because:",
      explanation: "The requested total exceeds the user's maximum spend.",
    });
  });
});
