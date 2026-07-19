import { DeterministicPurchaseMissionAgent } from "./deterministic-purchase-mission-agent";
import { OpenAIPurchaseMissionAgent } from "./openai-purchase-mission-agent";
import type { PurchaseMissionAgent } from "./purchase-mission-contracts";

const DEFAULT_OPENAI_MODEL = "gpt-5.6-sol";

/**
 * Credentials select the RealDeal model adapter locally. Credential-free test
 * and contributor environments retain the deterministic DemoLand fixture.
 */
export function createConfiguredPurchaseMissionAgent(): PurchaseMissionAgent {
  const configuredApiKey = process.env.OPENAI_API_KEY?.trim();
  if (configuredApiKey === undefined || configuredApiKey.length === 0) {
    return new DeterministicPurchaseMissionAgent();
  }

  return new OpenAIPurchaseMissionAgent({
    apiKey: configuredApiKey,
    model: process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL,
  });
}
