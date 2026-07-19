import { randomUUID } from "node:crypto";
import type { PublicDemoTurnstileConfiguration } from "./turnstile-configuration";

const CLOUDFLARE_SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAXIMUM_TURNSTILE_TOKEN_LENGTH = 2_048;
const SITEVERIFY_TIMEOUT_MILLISECONDS = 5_000;

interface CloudflareSiteverifyResponse {
  success?: unknown;
  hostname?: unknown;
  action?: unknown;
}

export type PublicDemoTurnstileDecision =
  | { verified: true }
  | { verified: false; reasonCode: "TURNSTILE_VERIFICATION_FAILED" };

/** Validates one browser token with Cloudflare before any provider work. */
export class PublicDemoTurnstileVerifier {
  constructor(
    private readonly input: {
      configuration: PublicDemoTurnstileConfiguration;
      fetchImplementation?: typeof fetch;
    },
  ) {}

  async verify(input: {
    token: unknown;
    clientAddress: string | null;
  }): Promise<PublicDemoTurnstileDecision> {
    const configuration = this.input.configuration;
    if (!configuration.verificationIsEnabled) {
      return { verified: true };
    }
    if (
      typeof input.token !== "string" ||
      input.token.length < 1 ||
      input.token.length > MAXIMUM_TURNSTILE_TOKEN_LENGTH
    ) {
      return { verified: false, reasonCode: "TURNSTILE_VERIFICATION_FAILED" };
    }
    if (
      configuration.secretKey === null ||
      configuration.expectedHostnames === null
    ) {
      return { verified: false, reasonCode: "TURNSTILE_VERIFICATION_FAILED" };
    }

    try {
      const siteverifyResponse = await (this.input.fetchImplementation ?? fetch)(
        CLOUDFLARE_SITEVERIFY_URL,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            secret: configuration.secretKey,
            response: input.token,
            remoteip: input.clientAddress ?? undefined,
            idempotency_key: randomUUID(),
          }),
          signal: AbortSignal.timeout(SITEVERIFY_TIMEOUT_MILLISECONDS),
        },
      );
      if (!siteverifyResponse.ok) {
        return { verified: false, reasonCode: "TURNSTILE_VERIFICATION_FAILED" };
      }

      const candidateResult =
        (await siteverifyResponse.json()) as CloudflareSiteverifyResponse;
      const verifiedHostname =
        typeof candidateResult.hostname === "string"
          ? candidateResult.hostname.toLowerCase()
          : null;
      if (
        candidateResult.success !== true ||
        verifiedHostname === null ||
        !configuration.expectedHostnames.includes(verifiedHostname) ||
        candidateResult.action !== configuration.expectedAction
      ) {
        return { verified: false, reasonCode: "TURNSTILE_VERIFICATION_FAILED" };
      }
      return { verified: true };
    } catch {
      return { verified: false, reasonCode: "TURNSTILE_VERIFICATION_FAILED" };
    }
  }
}
