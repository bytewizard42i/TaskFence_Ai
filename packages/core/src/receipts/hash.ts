import { canonicalizeJson } from "./canonical-json";

function bytesToLowercaseHexadecimal(bytes: Uint8Array): string {
  return Array.from(bytes, (byteValue) =>
    byteValue.toString(16).padStart(2, "0"),
  ).join("");
}

export async function calculateCanonicalSha256Hash(
  value: unknown,
): Promise<string> {
  const canonicalBytes = new TextEncoder().encode(canonicalizeJson(value));
  const digest = await crypto.subtle.digest("SHA-256", canonicalBytes);
  return `sha256:${bytesToLowercaseHexadecimal(new Uint8Array(digest))}`;
}
