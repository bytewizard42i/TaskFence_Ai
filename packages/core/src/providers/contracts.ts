import type {
  ActionEnvelope,
  Decision,
  Fence,
  ProviderEvidenceKind,
  Receipt,
  Scope,
  TaskFenceMode,
  FenceStatus,
} from "../schema";
import type {
  FenceMeterSnapshot,
  LedgerReconciliationCommand,
  LedgerReservation,
  LedgerReservationResult,
} from "../ledger/schema";

export interface ProviderProvenance {
  providerId: string;
  displayName: string;
  evidenceKind: ProviderEvidenceKind;
  createsExternalEffects: boolean;
  sourceReference: string;
}

export interface ClockProvider {
  readonly provenance: ProviderProvenance;
  now(): Date;
}

export interface GrantProvider {
  readonly provenance: ProviderProvenance;
  issueGrant(fence: Fence): Promise<{ grantId: string }>;
  delegateGrant(parentGrantId: string, childFence: Fence): Promise<{ grantId: string }>;
  authorizeAndSpend(
    grantId: string,
    scope: Scope,
    amountMinorUnits: string,
    counterparty?: string,
  ): Promise<{ authorized: boolean }>;
  revokeGrant(grantId: string): Promise<void>;
  isGrantActive(grantId: string): Promise<boolean>;
}

export interface LedgerProvider {
  readonly provenance: ProviderProvenance;
  registerFence(fence: Fence): Promise<FenceMeterSnapshot>;
  reserve(fence: Fence, action: ActionEnvelope): Promise<LedgerReservationResult>;
  settle(
    reservationId: string,
    settledAmountMinorUnits?: string,
  ): Promise<LedgerReservation>;
  release(
    reservationId: string,
    finalizationReason: string,
  ): Promise<LedgerReservation>;
  reconcile(command: LedgerReconciliationCommand): Promise<LedgerReservation>;
  transitionFence(
    fenceId: string,
    requestedFenceStatus: FenceStatus,
  ): Promise<FenceMeterSnapshot>;
  appendReceipt(receipt: Receipt): Promise<void>;
}

export interface ToolExecutionResult {
  providerOperationId: string;
  outputClassification: "public" | "private" | "secret";
  output: unknown;
}

export interface ToolProvider {
  readonly provenance: ProviderProvenance;
  execute(action: ActionEnvelope): Promise<ToolExecutionResult>;
}

export interface AgentProvider {
  readonly provenance: ProviderProvenance;
  proposeAction(fence: Fence, taskInstruction: string): Promise<ActionEnvelope>;
  explainDecision(decision: Decision): Promise<string>;
}

export interface TaskFenceProviders {
  mode: TaskFenceMode;
  grants: GrantProvider;
  ledger: LedgerProvider;
  tools: ToolProvider;
  agent: AgentProvider;
  clock: ClockProvider;
}

export class ProviderUnavailableError extends Error {
  readonly reasonCode = "DENY_PROVIDER_UNAVAILABLE" as const;

  constructor(providerName: string, configurationHint: string) {
    super(`${providerName} is unavailable. ${configurationHint}`);
    this.name = "ProviderUnavailableError";
  }
}

/**
 * DemoLand is a hard safety boundary, not a cosmetic label.
 * Any provider that can create an external effect is rejected during composition.
 */
export function assertDemoLandProviderIsolation(providers: TaskFenceProviders): void {
  if (providers.mode !== "demoLand") {
    return;
  }

  const configuredProviders = [
    providers.grants,
    providers.ledger,
    providers.tools,
    providers.agent,
    providers.clock,
  ];

  const unsafeProvider = configuredProviders.find(
    (candidateProvider) => candidateProvider.provenance.createsExternalEffects,
  );

  if (unsafeProvider !== undefined) {
    throw new Error(
      `DemoLand cannot load provider ${unsafeProvider.provenance.providerId} because it can create external effects.`,
    );
  }
}

export function modeTruthLabel(mode: TaskFenceMode): string {
  if (mode === "demoLand") {
    return "DEMO MODE - Artificial data and simulated providers - no money moves";
  }

  return "LIVE INTEGRATION - Verify each provider evidence label before activation";
}
