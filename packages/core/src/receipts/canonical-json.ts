type CanonicalJsonPrimitive = string | number | boolean | null;
type CanonicalJsonValue =
  | CanonicalJsonPrimitive
  | CanonicalJsonValue[]
  | { [propertyName: string]: CanonicalJsonValue };

function normalizeCanonicalJsonValue(value: unknown): CanonicalJsonValue {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error("Canonical JSON cannot contain a non-finite number.");
    }
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((arrayValue) => normalizeCanonicalJsonValue(arrayValue));
  }

  if (typeof value === "object") {
    const candidateObject = value as Record<string, unknown>;
    const canonicalObject: Record<string, CanonicalJsonValue> = {};

    for (const propertyName of Object.keys(candidateObject).sort()) {
      const propertyValue = candidateObject[propertyName];
      if (propertyValue === undefined) {
        /*
         * Optional schema fields represent absence as undefined in JavaScript.
         * JSON objects omit those properties, so canonicalization does the same
         * deterministically instead of signing a runtime-specific sentinel.
         */
        continue;
      }
      canonicalObject[propertyName] = normalizeCanonicalJsonValue(propertyValue);
    }

    return canonicalObject;
  }

  throw new Error(`Canonical JSON cannot encode a ${typeof value} value.`);
}

/**
 * Stable key ordering ensures that hashes and signatures do not depend on the
 * insertion order used by a particular runtime or adapter.
 */
export function canonicalizeJson(value: unknown): string {
  return JSON.stringify(normalizeCanonicalJsonValue(value));
}
