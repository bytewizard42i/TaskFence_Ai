import { purchaseDemoRunRequestSchema } from "@taskfence/core";
import { z } from "zod";

const MAXIMUM_TURNSTILE_TOKEN_CHARACTERS = 2_048;

/**
 * Public browsers may submit only the prescribed TaskFence purchase fields
 * plus Cloudflare's single-use bot-verification token.
 *
 * The strict object boundary matters: Zod normally strips unknown properties.
 * A public endpoint must instead reject free-form prompts, custom provider
 * arguments, arbitrary amounts, and every other field that TaskFence did not
 * explicitly authorize.
 */
export const publicPurchaseDemoRequestEnvelopeSchema =
  purchaseDemoRunRequestSchema
    .extend({
      turnstileToken: z
        .string()
        .trim()
        .min(1)
        .max(MAXIMUM_TURNSTILE_TOKEN_CHARACTERS)
        .nullable()
        .optional(),
    })
    .strict();
