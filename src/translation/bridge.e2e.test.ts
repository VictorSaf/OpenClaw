// src/translation/bridge.e2e.test.ts
import { describe, expect, it, vi } from "vitest";

vi.mock("./client.js", () => ({
  translateWithSidecar: vi.fn(
    async (_text: string, _src: string, tgt: string) => `[nllb:${tgt}] ${_text}`,
  ),
  translateWithDeepL: vi.fn(
    async (_text: string, _src: string, tgt: string) => `[deepl:${tgt}] ${_text}`,
  ),
  detectLanguage: vi.fn(async () => ({ lang: "ro", confidence: 0.95 })),
}));

vi.mock("../globals.js", () => ({
  logVerbose: vi.fn(),
}));

import type { TranslationBridgeConfig } from "./types.js";
import { translateInbound, translateOutbound } from "./bridge.js";

const fullConfig: TranslationBridgeConfig = {
  enabled: true,
  engines: {
    quality: { provider: "deepl", apiKey: "test-key" },
    bulk: { provider: "nllb" },
  },
  rules: [
    {
      contact: "+40712345678",
      channel: "whatsapp",
      type: "text",
      inbound: { from: "ro", to: "en", engine: "bulk" },
      outbound: { from: "en", to: "ro", engine: "quality" },
    },
    {
      contact: "8385103821",
      channel: "telegram",
      type: "text",
      inbound: { from: "ru", to: "en", engine: "bulk" },
      outbound: { from: "en", to: "ru", engine: "quality" },
    },
  ],
};

describe("Translation Bridge E2E", () => {
  it("full round-trip: inbound RO->EN (nllb), outbound EN->RO (deepl)", async () => {
    const inbound = await translateInbound({
      body: "Buna ziua, cum esti?",
      contactId: "+40712345678",
      channel: "whatsapp",
      config: fullConfig,
    });
    expect(inbound).not.toBeNull();
    expect(inbound!.translatedBody).toBe("[nllb:en] Buna ziua, cum esti?");

    const outbound = await translateOutbound({
      text: "I am fine, thank you!",
      contactId: "+40712345678",
      channel: "whatsapp",
      config: fullConfig,
    });
    expect(outbound).not.toBeNull();
    expect(outbound!.translatedText).toBe("[deepl:ro] I am fine, thank you!");
  });

  it("telegram rule: inbound RU->EN (nllb), outbound EN->RU (deepl)", async () => {
    const inbound = await translateInbound({
      body: "\u041f\u0440\u0438\u0432\u0435\u0442 \u043c\u0438\u0440",
      contactId: "8385103821",
      channel: "telegram",
      config: fullConfig,
    });
    expect(inbound!.translatedBody).toBe(
      "[nllb:en] \u041f\u0440\u0438\u0432\u0435\u0442 \u043c\u0438\u0440",
    );

    const outbound = await translateOutbound({
      text: "Hello back",
      contactId: "8385103821",
      channel: "telegram",
      config: fullConfig,
    });
    expect(outbound!.translatedText).toBe("[deepl:ru] Hello back");
  });

  it("no translation for unmatched contact", async () => {
    const result = await translateInbound({
      body: "test",
      contactId: "+9999999",
      channel: "whatsapp",
      config: fullConfig,
    });
    expect(result).toBeNull();
  });
});
