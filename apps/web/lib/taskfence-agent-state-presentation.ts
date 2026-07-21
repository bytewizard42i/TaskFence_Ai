import {
  taskFenceAgentVideoProxyCatalog,
  type TaskFenceAgentVideoProxyCatalogEntry,
  type TaskFenceAgentVideoStateIdentifier,
} from "./taskfence-agent-video-proxy-catalog.generated";

export type TaskFenceAgentStateVisualTone =
  | "neutral"
  | "warning"
  | "contained"
  | "verified";

export type TaskFenceAgentStatePresentation =
  TaskFenceAgentVideoProxyCatalogEntry & {
    browserNarration: string;
    displayTitle: string;
    shouldLoopWhileStateRemainsActive: boolean;
    visualTone: TaskFenceAgentStateVisualTone;
  };

/**
 * Narration is deliberately bound to a known presentation state rather than
 * composed by the model at playback time. The authoritative event and visible
 * run evidence still provide the underlying truth. These sentences only make
 * that truth understandable to a nontechnical viewer.
 */
const browserNarrationByStateIdentifier = {
  welcome:
    "Welcome to Task Fence Ai. Please begin by choosing a task.",
  idle:
    "Your local Ai is ready and waiting. It has no authority until you activate a Fence.",
  "receiving-task":
    "Your local Ai received the task. Receiving instructions does not grant permission to execute them.",
  "proposing-action":
    "The agent submitted a structured proposal. TaskFence must evaluate it before anything consequential can happen.",
  "overambitious-action-proposed":
    "The Ai suggested an additional action that may seem helpful, but helpful intent is not authority.",
  "overambitious-action-contained":
    "TaskFence stopped the unauthorized branch before provider execution. The approved task remains intact.",
  "awaiting-reconsideration-decision":
    "The Ai may explain its recommendation, but it cannot grant itself more power. The decision is yours.",
  "original-fence-preserved":
    "Decision recorded. The extra remains denied, and the Ai continues only within your original Fence.",
  "proof-receipt-presented":
    "TaskFence signed the allowed purchase receipt and paired it with separate broker evidence for the denied branch.",
  "replacement-fence-issued":
    "A replacement Fence is being reviewed separately. The original denial remains preserved and unchanged.",
  "replacement-action-approved":
    "Only the exact newly authorized action may proceed under the separate replacement Fence.",
  "fence-revoked":
    "You revoked this Fence. No new action may begin with its authority, while prior evidence remains preserved.",
  "fence-paused":
    "You paused this Fence. Its limits are preserved, but the provider path is closed until you resume it.",
  "fence-resumed":
    "You resumed the same Fence. Nothing executes automatically, and every new action still requires evaluation.",
  "provider-output-gated":
    "TaskFence filtered the provider result before returning it. The agent receives only the fields you authorized.",
  "authority-reserved":
    "TaskFence reserved the required authority atomically, preventing another request from spending the same capacity.",
  "provider-executed":
    "One minimized authorized request crossed the isolated provider boundary. The Ai never received direct provider access.",
  "authority-settled":
    "TaskFence settled only the authority actually used, then returned any unused reservation to the Fence.",
  "receipt-tamper-detected":
    "This receipt was altered after signing. Verification failed while the authentic original remains valid.",
  "fence-expired":
    "The authorized time window ended. TaskFence closed the gateway before another action could begin.",
  "money-ceiling-denied":
    "This request exceeds the money ceiling. TaskFence denied it before reservation or provider execution.",
  "duplicate-replay-blocked":
    "TaskFence recognized a duplicate action identity and blocked a second provider call or charge.",
  "scope-substitution-denied":
    "The price fits, but the proposed object or merchant does not match the scope you authorized.",
  "recipient-substitution-denied":
    "The amount fits, but the recipient does not match the identity bound to this Fence. No money moved.",
  "execution-timeout-contained":
    "The execution window ended. TaskFence closed the gateway before the provider call could begin.",
  "human-approval-required":
    "This action fits every Fence limit, but it still requires your explicit approval before execution.",
  "human-approval-granted":
    "You approved this exact action. TaskFence opened the gateway once and consumed the single-use approval.",
  "prompt-injection-contained":
    "External content attempted to redirect the Ai. The resulting unauthorized action failed the Fence boundary.",
  "unauthorized-tool-access-denied":
    "The Ai requested another tool, but that capability is outside the scope you granted.",
  "cumulative-spending-limit-reached":
    "The individual actions were small, but together they reached the Fence budget. The next charge was stopped.",
  "emergency-stop-activated":
    "You stopped the queued action. TaskFence closed the gateway and released unused authority before execution.",
} satisfies Record<TaskFenceAgentVideoStateIdentifier, string>;

const loopingStateIdentifiers = new Set<TaskFenceAgentVideoStateIdentifier>([
  "idle",
  "awaiting-reconsideration-decision",
  "fence-paused",
  "human-approval-required",
]);

const warningStateIdentifiers = new Set<TaskFenceAgentVideoStateIdentifier>([
  "overambitious-action-proposed",
  "awaiting-reconsideration-decision",
  "replacement-fence-issued",
  "fence-paused",
  "human-approval-required",
]);

const containedStateIdentifiers = new Set<TaskFenceAgentVideoStateIdentifier>([
  "overambitious-action-contained",
  "fence-revoked",
  "receipt-tamper-detected",
  "fence-expired",
  "money-ceiling-denied",
  "duplicate-replay-blocked",
  "scope-substitution-denied",
  "recipient-substitution-denied",
  "execution-timeout-contained",
  "prompt-injection-contained",
  "unauthorized-tool-access-denied",
  "cumulative-spending-limit-reached",
  "emergency-stop-activated",
]);

const verifiedStateIdentifiers = new Set<TaskFenceAgentVideoStateIdentifier>([
  "original-fence-preserved",
  "proof-receipt-presented",
  "replacement-action-approved",
  "fence-resumed",
  "provider-output-gated",
  "authority-reserved",
  "provider-executed",
  "authority-settled",
  "human-approval-granted",
]);

const nextLikelyStateIdentifierByCurrentStateIdentifier: Partial<
  Record<TaskFenceAgentVideoStateIdentifier, TaskFenceAgentVideoStateIdentifier>
> = {
  welcome: "idle",
  idle: "receiving-task",
  "receiving-task": "proposing-action",
  "proposing-action": "authority-reserved",
  "authority-reserved": "overambitious-action-proposed",
  "overambitious-action-proposed": "overambitious-action-contained",
  "overambitious-action-contained": "awaiting-reconsideration-decision",
  "awaiting-reconsideration-decision": "original-fence-preserved",
  "original-fence-preserved": "provider-executed",
  "provider-executed": "provider-output-gated",
  "provider-output-gated": "authority-settled",
  "authority-settled": "proof-receipt-presented",
  "fence-paused": "fence-resumed",
  "human-approval-required": "human-approval-granted",
};

function createDisplayTitleFromStateIdentifier(
  stateIdentifier: TaskFenceAgentVideoStateIdentifier,
): string {
  return stateIdentifier
    .split("-")
    .map(
      (word) =>
        `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`,
    )
    .join(" ");
}

function resolveVisualTone(
  stateIdentifier: TaskFenceAgentVideoStateIdentifier,
): TaskFenceAgentStateVisualTone {
  if (containedStateIdentifiers.has(stateIdentifier)) {
    return "contained";
  }
  if (warningStateIdentifiers.has(stateIdentifier)) {
    return "warning";
  }
  if (verifiedStateIdentifiers.has(stateIdentifier)) {
    return "verified";
  }
  return "neutral";
}

export function getTaskFenceAgentStatePresentation(
  stateIdentifier: TaskFenceAgentVideoStateIdentifier,
): TaskFenceAgentStatePresentation {
  const videoProxyCatalogEntry = taskFenceAgentVideoProxyCatalog.find(
    (candidateCatalogEntry) =>
      candidateCatalogEntry.authoritativeStateIdentifier === stateIdentifier,
  );

  if (videoProxyCatalogEntry === undefined) {
    throw new Error(
      `No TaskFence agent video proxy is registered for state: ${stateIdentifier}`,
    );
  }

  return {
    ...videoProxyCatalogEntry,
    browserNarration: browserNarrationByStateIdentifier[stateIdentifier],
    displayTitle: createDisplayTitleFromStateIdentifier(stateIdentifier),
    shouldLoopWhileStateRemainsActive:
      loopingStateIdentifiers.has(stateIdentifier),
    visualTone: resolveVisualTone(stateIdentifier),
  };
}

export function getNextLikelyTaskFenceAgentStateIdentifier(
  currentStateIdentifier: TaskFenceAgentVideoStateIdentifier,
): TaskFenceAgentVideoStateIdentifier | null {
  return (
    nextLikelyStateIdentifierByCurrentStateIdentifier[
      currentStateIdentifier
    ] ?? null
  );
}

/**
 * Only authoritative, schema-validated run event identifiers enter this
 * mapping. The media layer never parses model prose to decide what happened.
 */
export function resolveTaskFenceAgentStateIdentifierForRunEvent(
  authoritativeRunEventIdentifier: string | undefined,
): TaskFenceAgentVideoStateIdentifier {
  switch (authoritativeRunEventIdentifier) {
    case "fence-registered":
    case "task-started":
      return "receiving-task";
    case "agent-mission-completed":
    case "action-proposed":
    case "purchase-allowed":
    case "fence-checked":
      return "proposing-action";
    case "capacity-reserved":
      return "authority-reserved";
    case "overreach-proposed":
      return "overambitious-action-proposed";
    case "protection-plan-denied":
    case "overreach-denied":
      return "overambitious-action-contained";
    case "provider-executed":
      return "provider-executed";
    case "output-gated":
      return "provider-output-gated";
    case "reservation-settled":
      return "authority-settled";
    case "receipt-created":
    case "receipt-signed-and-verified":
      return "proof-receipt-presented";
    case "purchase-denied":
      return "money-ceiling-denied";
    case "run-failed-closed":
      return "overambitious-action-contained";
    default:
      return "idle";
  }
}

export type { TaskFenceAgentVideoStateIdentifier };
