import type { TranslationBridgeConfig, TranslationDirection } from "./types.js";
import { translateWithDeepL, translateWithSidecar } from "./client.js";

export async function translateForRule(
  text: string,
  direction: TranslationDirection,
  config: TranslationBridgeConfig,
): Promise<string> {
  const engineConfig = config.engines?.[direction.engine];
  if (!engineConfig) {
    throw new Error(`Unknown translation engine: "${direction.engine}"`);
  }

  switch (engineConfig.provider) {
    case "nllb":
      return translateWithSidecar(
        text,
        direction.from,
        direction.to,
        engineConfig.sidecarUrl ?? config.sidecar?.url,
      );
    case "deepl": {
      if (!engineConfig.apiKey) {
        throw new Error(`DeepL engine "${direction.engine}" requires an apiKey`);
      }
      return translateWithDeepL(text, direction.from, direction.to, engineConfig.apiKey);
    }
    default:
      throw new Error(
        `Unsupported provider "${(engineConfig as { provider: string }).provider}" for engine "${direction.engine}"`,
      );
  }
}
