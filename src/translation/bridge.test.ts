import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TranslationBridgeConfig } from "./types.js";

vi.mock("./router.js", () => ({
  translateForRule: vi.fn(async (text: string) => "[translated] " + text),
}));

vi.mock("../globals.js", () => ({
  logVerbose: vi.fn(),
}));

import { translateInbound, translateOutbound } from "./bridge.js";
import { translateForRule } from "./router.js";

const baseConfig: TranslationBridgeConfig = {
  enabled: true,
  rules: [
    {
      contact: "+40712345678",
      channel: "whatsapp",
      type: "text",
      inbound: { from: "ro", to: "en", engine: "nllb_local" },
      outbound: { from: "en", to: "ro", engine: "nllb_local" },
    },
    {
      contact: "@greekuser",
      channel: "telegram",
      type: "text",
      inbound: { from: "el", to: "en", engine: "nllb_local" },
      outbound: { from: "en", to: "el", engine: "nllb_local" },
    },
  ],
  engines: {
    nllb_local: { provider: "nllb", model: "nllb-200-distilled-600M" },
  },
  sidecar: { url: "http://127.0.0.1:18790", autoStart: true },
};

describe("translateInbound", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("translates when a matching rule exists", async () => {
    const result = await translateInbound({
      body: "Salut, ce faci?",
      contactId: "+40712345678",
      channel: "whatsapp",
      config: baseConfig,
    });
    expect(result).not.toBeNull();
    expect(result!.translatedBody).toBe("[translated] Salut, ce faci?");
    expect(result!.originalBody).toBe("Salut, ce faci?");
    expect(result!.rule).toEqual({ from: "ro", to: "en", engine: "nllb_local" });
    expect(translateForRule).toHaveBeenCalledOnce();
  });

  it("returns null when no rule matches the contact", async () => {
    const result = await translateInbound({
      body: "Hello",
      contactId: "unknown_user",
      channel: "whatsapp",
      config: baseConfig,
    });
    expect(result).toBeNull();
    expect(translateForRule).not.toHaveBeenCalled();
  });

  it("returns null when the bridge is disabled", async () => {
    const disabledConfig: TranslationBridgeConfig = { ...baseConfig, enabled: false };
    const result = await translateInbound({
      body: "Salut",
      contactId: "+40712345678",
      channel: "whatsapp",
      config: disabledConfig,
    });
    expect(result).toBeNull();
    expect(translateForRule).not.toHaveBeenCalled();
  });

  it("returns null when body is empty", async () => {
    const result = await translateInbound({
      body: "",
      contactId: "+40712345678",
      channel: "whatsapp",
      config: baseConfig,
    });
    expect(result).toBeNull();
  });

  it("returns null when body is whitespace only", async () => {
    const result = await translateInbound({
      body: "   ",
      contactId: "+40712345678",
      channel: "whatsapp",
      config: baseConfig,
    });
    expect(result).toBeNull();
  });

  it("returns null when translation throws and does not propagate", async () => {
    vi.mocked(translateForRule).mockRejectedValueOnce(new Error("Network failure"));
    const result = await translateInbound({
      body: "Salut",
      contactId: "+40712345678",
      channel: "whatsapp",
      config: baseConfig,
    });
    expect(result).toBeNull();
  });
});

describe("translateOutbound", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("translates when a matching rule exists", async () => {
    const result = await translateOutbound({
      text: "Hello, how are you?",
      contactId: "@greekuser",
      channel: "telegram",
      config: baseConfig,
    });
    expect(result).not.toBeNull();
    expect(result!.translatedText).toBe("[translated] Hello, how are you?");
    expect(result!.originalText).toBe("Hello, how are you?");
    expect(result!.rule).toEqual({ from: "en", to: "el", engine: "nllb_local" });
    expect(translateForRule).toHaveBeenCalledOnce();
  });

  it("returns null when no rule matches the contact", async () => {
    const result = await translateOutbound({
      text: "Hello",
      contactId: "unknown_user",
      channel: "telegram",
      config: baseConfig,
    });
    expect(result).toBeNull();
    expect(translateForRule).not.toHaveBeenCalled();
  });

  it("returns null when the bridge is disabled", async () => {
    const disabledConfig: TranslationBridgeConfig = { ...baseConfig, enabled: false };
    const result = await translateOutbound({
      text: "Hello",
      contactId: "@greekuser",
      channel: "telegram",
      config: disabledConfig,
    });
    expect(result).toBeNull();
  });

  it("returns null when text is empty", async () => {
    const result = await translateOutbound({
      text: "",
      contactId: "@greekuser",
      channel: "telegram",
      config: baseConfig,
    });
    expect(result).toBeNull();
  });

  it("returns null when text is whitespace only", async () => {
    const result = await translateOutbound({
      text: "   ",
      contactId: "@greekuser",
      channel: "telegram",
      config: baseConfig,
    });
    expect(result).toBeNull();
  });

  it("returns null when translation throws and does not propagate", async () => {
    vi.mocked(translateForRule).mockRejectedValueOnce(new Error("API timeout"));
    const result = await translateOutbound({
      text: "Hello",
      contactId: "@greekuser",
      channel: "telegram",
      config: baseConfig,
    });
    expect(result).toBeNull();
  });
});
