import { isIP } from "node:net";

const UNATTRIBUTED_CLIENT_IDENTIFIER = "ip:unattributed";

function normalizeIpAddress(candidateAddress: string | null): string | null {
  const trimmedAddress = candidateAddress?.trim();
  if (trimmedAddress === undefined || isIP(trimmedAddress) === 0) {
    return null;
  }
  return trimmedAddress;
}

/**
 * Uses the address headers supplied by the future trusted HTTPS tunnel.
 *
 * The broker is deliberately bound to host loopback, so an internet client
 * cannot connect directly and forge these headers. If that network invariant
 * changes, this trust decision must be revisited before public deployment.
 */
export function readPublicDemoClientIdentifier(request: Request): string {
  const clientAddress = readPublicDemoClientAddress(request);
  return clientAddress === null
    ? UNATTRIBUTED_CLIENT_IDENTIFIER
    : `ip:${clientAddress}`;
}

export function readPublicDemoClientAddress(request: Request): string | null {
  const cloudflareClientAddress = normalizeIpAddress(
    request.headers.get("CF-Connecting-IP"),
  );
  if (cloudflareClientAddress !== null) {
    return cloudflareClientAddress;
  }

  const firstForwardedAddress =
    request.headers.get("X-Forwarded-For")?.split(",", 1)[0] ?? null;
  const forwardedClientAddress = normalizeIpAddress(firstForwardedAddress);
  if (forwardedClientAddress !== null) {
    return forwardedClientAddress;
  }
  return null;
}
