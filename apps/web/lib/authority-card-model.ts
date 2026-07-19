import type {
  DemoTaskParameterSelections,
  DemoTaskPreset,
  FenceMeterSnapshot,
} from "@taskfence/core";

export interface AuthorityInstrumentModel {
  instrumentId: "money" | "time" | "scope";
  eyebrow: string;
  primaryValue: string;
  supportingValue: string;
  detail: string;
  fillPercentage: number;
  tone: "cyan" | "amber" | "violet";
}

export interface AuthorityCardModel {
  authorityIdentifier: string;
  instruments: AuthorityInstrumentModel[];
  providerLabel: string;
  approvalLabel: string;
}

interface CreateAuthorityCardModelInput {
  taskPreset: DemoTaskPreset;
  parameterSelections: DemoTaskParameterSelections;
  meterSnapshot?: FenceMeterSnapshot | null;
}

const moneyParameterIdentifierByTaskKind = {
  purchase: "maximumTotal",
  flight: "maximumFare",
  transfer: "amount",
  stock: "orderSize",
} as const;

/**
 * Converts task-specific dropdowns into the three universal authority concepts
 * TaskFence wants a normal person to recognize: money, time, and scope.
 * This is presentation mapping only. Enforcement continues to use the typed
 * Fence and ledger, never these display strings.
 */
export function createAuthorityCardModel(
  input: CreateAuthorityCardModelInput,
): AuthorityCardModel {
  const selectedMoneyParameterIdentifier =
    moneyParameterIdentifierByTaskKind[input.taskPreset.taskKind];
  const selectedMoneyMinorUnits = parseMinorUnits(
    input.parameterSelections[selectedMoneyParameterIdentifier],
  );
  const spentMinorUnits = parseMinorUnits(
    input.meterSnapshot?.cumulativeSpentMinorUnits,
  );
  const reservedMinorUnits = parseMinorUnits(
    input.meterSnapshot?.cumulativeReservedMinorUnits,
  );
  const consumedMinorUnits = spentMinorUnits + reservedMinorUnits;
  const consumedMoneyPercentage =
    selectedMoneyMinorUnits === 0
      ? 0
      : Math.min(100, (consumedMinorUnits / selectedMoneyMinorUnits) * 100);

  return {
    authorityIdentifier:
      input.meterSnapshot?.fenceId ??
      `PREVIEW-${input.taskPreset.presetId.toUpperCase()}`,
    instruments: [
      {
        instrumentId: "money",
        eyebrow: "MONEY CEILING",
        primaryValue: formatMinorUnits(selectedMoneyMinorUnits),
        supportingValue:
          input.meterSnapshot === undefined || input.meterSnapshot === null
            ? "100% AVAILABLE"
            : `${formatMinorUnits(spentMinorUnits)} USED`,
        detail:
          reservedMinorUnits > 0
            ? `${formatMinorUnits(reservedMinorUnits)} is atomically reserved.`
            : "No unreported spend can cross this ceiling.",
        fillPercentage: consumedMoneyPercentage,
        tone: "cyan",
      },
      createTimeInstrument(input.taskPreset, input.parameterSelections),
      createScopeInstrument(input.taskPreset, input.parameterSelections),
    ],
    providerLabel: createProviderLabel(
      input.taskPreset,
      input.parameterSelections,
    ),
    approvalLabel: createApprovalLabel(
      input.taskPreset,
      input.parameterSelections,
    ),
  };
}

function createTimeInstrument(
  taskPreset: DemoTaskPreset,
  parameterSelections: DemoTaskParameterSelections,
): AuthorityInstrumentModel {
  if (taskPreset.taskKind === "purchase") {
    const timeoutLabel = findSelectedOptionLabel(
      taskPreset,
      parameterSelections,
      "timeout",
    );
    return {
      instrumentId: "time",
      eyebrow: "TIME WINDOW",
      primaryValue: timeoutLabel.toUpperCase(),
      supportingValue: "AUTO EXPIRES",
      detail: "Authority ends even if the agent keeps trying.",
      fillPercentage: 100,
      tone: "amber",
    };
  }

  if (taskPreset.taskKind === "flight") {
    const travelDateLabel = findSelectedOptionLabel(
      taskPreset,
      parameterSelections,
      "travelDate",
    );
    return {
      instrumentId: "time",
      eyebrow: "DATE BOUNDARY",
      primaryValue: travelDateLabel.toUpperCase(),
      supportingValue: "EXACT DATE",
      detail: "The agent cannot move the trip to another day.",
      fillPercentage: 100,
      tone: "amber",
    };
  }

  if (taskPreset.taskKind === "stock") {
    const expirationLabel = findSelectedOptionLabel(
      taskPreset,
      parameterSelections,
      "expiration",
    );
    return {
      instrumentId: "time",
      eyebrow: "ORDER EXPIRY",
      primaryValue: expirationLabel.toUpperCase(),
      supportingValue: "AUTO EXPIRES",
      detail: "Unused trading authority does not remain open.",
      fillPercentage: 100,
      tone: "amber",
    };
  }

  return {
    instrumentId: "time",
    eyebrow: "LIFECYCLE",
    primaryValue: "ONE ACTION",
    supportingValue: "THEN CLOSED",
    detail: "Transfer authority ends after its one exact settlement.",
    fillPercentage: 100,
    tone: "amber",
  };
}

function createScopeInstrument(
  taskPreset: DemoTaskPreset,
  parameterSelections: DemoTaskParameterSelections,
): AuthorityInstrumentModel {
  if (taskPreset.taskKind === "flight") {
    const originLabel = findSelectedOptionLabel(
      taskPreset,
      parameterSelections,
      "origin",
    );
    const destinationLabel = findSelectedOptionLabel(
      taskPreset,
      parameterSelections,
      "destination",
    );
    return {
      instrumentId: "scope",
      eyebrow: "EXACT SCOPE",
      primaryValue: `${airportCode(originLabel)} → ${airportCode(destinationLabel)}`,
      supportingValue: "ONE ROUTE",
      detail: "Nearby airports and destination substitutions are blocked.",
      fillPercentage: 100,
      tone: "violet",
    };
  }

  const scopeParameterIdentifier =
    taskPreset.taskKind === "purchase"
      ? "product"
      : taskPreset.taskKind === "transfer"
        ? "recipient"
        : "ticker";
  const scopeLabel = findSelectedOptionLabel(
    taskPreset,
    parameterSelections,
    scopeParameterIdentifier,
  );

  return {
    instrumentId: "scope",
    eyebrow: "EXACT SCOPE",
    primaryValue: scopeLabel.toUpperCase(),
    supportingValue: "ONE TARGET",
    detail:
      taskPreset.taskKind === "transfer"
        ? "Recipient substitutions are blocked before settlement."
        : "Alternatives and substitutions require a new Fence.",
    fillPercentage: 100,
    tone: "violet",
  };
}

function createProviderLabel(
  taskPreset: DemoTaskPreset,
  parameterSelections: DemoTaskParameterSelections,
): string {
  if (taskPreset.taskKind === "purchase") {
    return findSelectedOptionLabel(
      taskPreset,
      parameterSelections,
      "merchant",
    );
  }
  if (taskPreset.taskKind === "transfer") {
    return findSelectedOptionLabel(
      taskPreset,
      parameterSelections,
      "sourceAccount",
    );
  }
  if (taskPreset.taskKind === "flight") {
    return "TaskFence airline sandbox";
  }
  return "TaskFence brokerage sandbox";
}

function createApprovalLabel(
  taskPreset: DemoTaskPreset,
  parameterSelections: DemoTaskParameterSelections,
): string {
  const approvalParameterIdentifier =
    taskPreset.taskKind === "purchase" ? "accessories" : "approval";
  const approvalParameterExists = taskPreset.parameters.some(
    (parameter) => parameter.parameterId === approvalParameterIdentifier,
  );

  if (!approvalParameterExists) {
    return "Fence activation";
  }

  return findSelectedOptionLabel(
    taskPreset,
    parameterSelections,
    approvalParameterIdentifier,
  );
}

function findSelectedOptionLabel(
  taskPreset: DemoTaskPreset,
  parameterSelections: DemoTaskParameterSelections,
  parameterIdentifier: string,
): string {
  const parameter = taskPreset.parameters.find(
    (candidateParameter) =>
      candidateParameter.parameterId === parameterIdentifier,
  );
  if (parameter === undefined) {
    return "Not configured";
  }

  const selectedValue =
    parameterSelections[parameterIdentifier] ?? parameter.defaultValue;
  return (
    parameter.options.find((option) => option.value === selectedValue)?.label ??
    selectedValue
  );
}

function parseMinorUnits(candidateValue: string | undefined): number {
  const parsedValue = Number(candidateValue ?? "0");
  return Number.isFinite(parsedValue) && parsedValue >= 0 ? parsedValue : 0;
}

function formatMinorUnits(amountMinorUnits: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amountMinorUnits / 100);
}

function airportCode(airportLabel: string): string {
  const airportCodeMatch = airportLabel.match(/\(([A-Z]{3})\)/);
  return airportCodeMatch?.[1] ?? airportLabel;
}
