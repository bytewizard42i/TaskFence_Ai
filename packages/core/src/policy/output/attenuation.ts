import type {
  OutputClassification,
  OutputMemoryMode,
  OutputRetentionMode,
  OutputReturnMode,
  ResultPolicy,
  SensitiveDataHandling,
} from "./schema";

export interface ResultPolicyAttenuationComparison {
  isSubset: boolean;
  isStrictlyNarrower: boolean;
  violations: string[];
}

function isSetSubset(
  candidateSubsetValues: readonly string[],
  candidateSupersetValues: readonly string[],
): boolean {
  const candidateSuperset = new Set(candidateSupersetValues);
  return candidateSubsetValues.every((value) => candidateSuperset.has(value));
}

function isSetStrictSubset(
  candidateSubsetValues: readonly string[],
  candidateSupersetValues: readonly string[],
): boolean {
  return (
    candidateSubsetValues.length < candidateSupersetValues.length &&
    isSetSubset(candidateSubsetValues, candidateSupersetValues)
  );
}

function isRankNarrowerOrEqual<T extends string>(
  childValue: T,
  parentValue: T,
  rankByValue: Record<T, number>,
): boolean {
  return rankByValue[childValue] <= rankByValue[parentValue];
}

function compareRankedDimension<T extends string>(
  childValue: T,
  parentValue: T,
  rankByValue: Record<T, number>,
  violationMessage: string,
  violations: string[],
): boolean {
  const childRank = rankByValue[childValue];
  const parentRank = rankByValue[parentValue];

  if (childRank > parentRank) {
    violations.push(violationMessage);
    return false;
  }

  return childRank < parentRank;
}

export function compareResultPolicyAttenuation(
  parentResultPolicy: ResultPolicy,
  childResultPolicy: ResultPolicy,
): ResultPolicyAttenuationComparison {
  const violations: string[] = [];
  let isStrictlyNarrower = false;

  if (
    !isSetSubset(
      childResultPolicy.allowedOutputFields,
      parentResultPolicy.allowedOutputFields,
    )
  ) {
    violations.push("Child allowed output fields are not a subset of the parent.");
  } else if (
    isSetStrictSubset(
      childResultPolicy.allowedOutputFields,
      parentResultPolicy.allowedOutputFields,
    )
  ) {
    isStrictlyNarrower = true;
  }

  if (
    !isSetSubset(
      parentResultPolicy.forbiddenOutputFields,
      childResultPolicy.forbiddenOutputFields,
    )
  ) {
    violations.push("Child forbidden output fields omit a parent prohibition.");
  } else if (
    isSetStrictSubset(
      parentResultPolicy.forbiddenOutputFields,
      childResultPolicy.forbiddenOutputFields,
    )
  ) {
    isStrictlyNarrower = true;
  }

  const classificationRank: Record<OutputClassification, number> = {
    public: 0,
    private: 1,
    secret: 2,
  };
  const memoryRank: Record<OutputMemoryMode, number> = {
    none: 0,
    "summary-only": 1,
    "sanitized-result": 2,
  };
  const returnModeRank: Record<OutputReturnMode, number> = {
    "summary-only": 0,
    "allowed-fields": 1,
  };
  const retentionRank: Record<OutputRetentionMode, number> = {
    none: 0,
    "audit-hash-only": 1,
    "sanitized-summary": 2,
  };
  const sensitiveHandlingRank: Record<SensitiveDataHandling, number> = {
    deny: 0,
    redact: 1,
  };
  const forbiddenFieldBehaviorRank = { deny: 0, redact: 1 } as const;

  const classificationIsNarrower = compareRankedDimension(
    childResultPolicy.maximumClassification,
    parentResultPolicy.maximumClassification,
    classificationRank,
    "Child output classification is broader than the parent.",
    violations,
  );
  const memoryPermissionIsNarrower = compareRankedDimension(
    childResultPolicy.memoryMode,
    parentResultPolicy.memoryMode,
    memoryRank,
    "Child memory permission is broader than the parent.",
    violations,
  );
  const returnModeIsNarrower = compareRankedDimension(
    childResultPolicy.returnMode,
    parentResultPolicy.returnMode,
    returnModeRank,
    "Child return mode is broader than the parent.",
    violations,
  );
  const retentionModeIsNarrower = compareRankedDimension(
    childResultPolicy.retentionMode,
    parentResultPolicy.retentionMode,
    retentionRank,
    "Child retention mode is broader than the parent.",
    violations,
  );
  const secretDataHandlingIsNarrower = compareRankedDimension(
    childResultPolicy.secretDataHandling,
    parentResultPolicy.secretDataHandling,
    sensitiveHandlingRank,
    "Child secret-data handling is broader than the parent.",
    violations,
  );
  const personalDataHandlingIsNarrower = compareRankedDimension(
    childResultPolicy.personalDataHandling,
    parentResultPolicy.personalDataHandling,
    sensitiveHandlingRank,
    "Child personal-data handling is broader than the parent.",
    violations,
  );

  isStrictlyNarrower =
    isStrictlyNarrower ||
    classificationIsNarrower ||
    memoryPermissionIsNarrower ||
    returnModeIsNarrower ||
    retentionModeIsNarrower ||
    secretDataHandlingIsNarrower ||
    personalDataHandlingIsNarrower;

  if (
    !isRankNarrowerOrEqual(
      childResultPolicy.forbiddenFieldBehavior,
      parentResultPolicy.forbiddenFieldBehavior,
      forbiddenFieldBehaviorRank,
    )
  ) {
    violations.push("Child forbidden-field behavior is broader than the parent.");
  } else if (
    childResultPolicy.forbiddenFieldBehavior !==
    parentResultPolicy.forbiddenFieldBehavior
  ) {
    isStrictlyNarrower = true;
  }

  if (childResultPolicy.maximumBytes > parentResultPolicy.maximumBytes) {
    violations.push("Child byte limit exceeds the parent.");
  } else if (childResultPolicy.maximumBytes < parentResultPolicy.maximumBytes) {
    isStrictlyNarrower = true;
  }

  if (childResultPolicy.maximumRecords > parentResultPolicy.maximumRecords) {
    violations.push("Child record limit exceeds the parent.");
  } else if (
    childResultPolicy.maximumRecords < parentResultPolicy.maximumRecords
  ) {
    isStrictlyNarrower = true;
  }

  return {
    isSubset: violations.length === 0,
    isStrictlyNarrower: violations.length === 0 && isStrictlyNarrower,
    violations,
  };
}
