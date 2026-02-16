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
      let apiKey = engineConfig.apiKey;
      if (apiKey?.startsWith("$")) {
        apiKey = process.env[apiKey.slice(1)] ?? "";
      }
      if (!apiKey) {
        throw new Error(
          `DeepL engine "${direction.engine}" requires an apiKey (or $ENV_VAR reference)`,
        );
      }
      return translateWithDeepL(text, direction.from, direction.to, apiKey);
    }
    default:
      throw new Error(
        `Unsupported provider "${(engineConfig as { provider: string }).provider}" for engine "${direction.engine}"`,
      );
  }
}
