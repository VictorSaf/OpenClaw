import { z } from "zod";

const TranslationEngineConfigSchema = z
  .object({
    provider: z.union([z.literal("deepl"), z.literal("nllb")]),
    tier: z.string().optional(),
    model: z.string().optional(),
    apiKey: z.string().optional(),
    sidecarUrl: z.string().optional(),
  })
  .strict();

const TranslationDirectionSchema = z
  .object({
    from: z.string().min(2).max(5),
    to: z.string().min(2).max(5),
    engine: z.string(),
  })
  .strict();

const TranslationRuleSchema = z
  .object({
    contact: z.string(),
    channel: z.union([z.literal("whatsapp"), z.literal("telegram")]),
    type: z
      .union([z.literal("text"), z.literal("text+voice")])
      .optional()
      .default("text"),
    inbound: TranslationDirectionSchema,
    outbound: TranslationDirectionSchema,
  })
  .strict();

export const TranslationBridgeSchema = z
  .object({
    enabled: z.boolean().optional().default(true),
    engines: z.record(z.string(), TranslationEngineConfigSchema).optional(),
    rules: z.array(TranslationRuleSchema).optional().default([]),
    sidecar: z
      .object({
        url: z.string().optional().default("http://127.0.0.1:18790"),
        autoStart: z.boolean().optional().default(true),
      })
      .strict()
      .optional(),
  })
  .strict();

export type TranslationBridgeConfig = z.infer<typeof TranslationBridgeSchema>;
export type TranslationRule = z.infer<typeof TranslationRuleSchema>;
export type TranslationDirection = z.infer<typeof TranslationDirectionSchema>;
