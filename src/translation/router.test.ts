import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TranslationBridgeConfig, TranslationDirection } from "./types.js";

vi.mock("./client.js", () => ({
  translateWithSidecar: vi.fn(async () => "sidecar-result"),
  translateWithDeepL: vi.fn(async () => "deepl-result"),
}));

import { translateWithDeepL, translateWithSidecar } from "./client.js";
import { translateForRule } from "./router.js";

describe("translateForRule", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const baseConfig: TranslationBridgeConfig = {
    enabled: true,
    rules: [],
    engines: {
      nllb_local: { provider: "nllb", model: "nllb-200-distilled-600M" },
      deepl_free: { provider: "deepl", apiKey: "test-key" },
    },
    sidecar: { url: "http://127.0.0.1:18790", autoStart: true },
  };

  it("routes nllb provider to sidecar", async () => {
    const direction: TranslationDirection = { from: "ro", to: "en", engine: "nllb_local" };
    const result = await translateForRule("Salut", direction, baseConfig);
    expect(result).toBe("sidecar-result");
    expect(translateWithSidecar).toHaveBeenCalledWith(
      "Salut",
      "ro",
      "en",
      "http://127.0.0.1:18790",
    );
  });

  it("routes deepl provider to DeepL API", async () => {
    const direction: TranslationDirection = { from: "en", to: "ro", engine: "deepl_free" };
    const result = await translateForRule("Hello", direction, baseConfig);
    expect(result).toBe("deepl-result");
    expect(translateWithDeepL).toHaveBeenCalledWith("Hello", "en", "ro", "test-key");
  });

  it("uses engine-level sidecarUrl over global sidecar url", async () => {
    const config: TranslationBridgeConfig = {
      ...baseConfig,
      engines: {
        nllb_custom: {
          provider: "nllb",
          sidecarUrl: "http://custom:9999",
        },
      },
    };
    const direction: TranslationDirection = { from: "el", to: "en", engine: "nllb_custom" };
    await translateForRule("test", direction, config);
    expect(translateWithSidecar).toHaveBeenCalledWith("test", "el", "en", "http://custom:9999");
  });

  it("throws on unknown engine name", async () => {
    const direction: TranslationDirection = { from: "en", to: "ro", engine: "nonexistent" };
    await expect(translateForRule("test", direction, baseConfig)).rejects.toThrow(
      'Unknown translation engine: "nonexistent"',
    );
  });

  it("throws when deepl engine has no apiKey", async () => {
    const config: TranslationBridgeConfig = {
      ...baseConfig,
      engines: {
        deepl_nokey: { provider: "deepl" },
      },
    };
    const direction: TranslationDirection = { from: "en", to: "ro", engine: "deepl_nokey" };
    await expect(translateForRule("test", direction, config)).rejects.toThrow(
      'DeepL engine "deepl_nokey" requires an apiKey',
    );
  });
});
