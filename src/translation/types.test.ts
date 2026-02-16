import { describe, expect, it } from "vitest";
import { TranslationBridgeSchema } from "./types.js";

describe("TranslationBridgeSchema", () => {
  it("parses a full valid config", () => {
    const input = {
      enabled: true,
      engines: {
        nllb_local: {
          provider: "nllb" as const,
          model: "nllb-200-distilled-600M",
        },
        deepl_free: {
          provider: "deepl" as const,
          apiKey: "test-key-123",
          tier: "free",
        },
      },
      rules: [
        {
          contact: "+40712345678",
          channel: "whatsapp" as const,
          type: "text" as const,
          inbound: { from: "ro", to: "en", engine: "nllb_local" },
          outbound: { from: "en", to: "ro", engine: "nllb_local" },
        },
      ],
      sidecar: {
        url: "http://localhost:9999",
        autoStart: false,
      },
    };
    const result = TranslationBridgeSchema.parse(input);
    expect(result.enabled).toBe(true);
    expect(result.rules).toHaveLength(1);
    expect(result.rules[0].contact).toBe("+40712345678");
    expect(result.sidecar?.url).toBe("http://localhost:9999");
  });

  it("accepts empty config with defaults", () => {
    const result = TranslationBridgeSchema.parse({});
    expect(result.enabled).toBe(true);
    expect(result.rules).toEqual([]);
  });

  it("defaults type to 'text' when omitted", () => {
    const result = TranslationBridgeSchema.parse({
      rules: [
        {
          contact: "user123",
          channel: "telegram",
          inbound: { from: "el", to: "en", engine: "nllb" },
          outbound: { from: "en", to: "el", engine: "nllb" },
        },
      ],
    });
    expect(result.rules[0].type).toBe("text");
  });

  it("defaults sidecar url and autoStart", () => {
    const result = TranslationBridgeSchema.parse({ sidecar: {} });
    expect(result.sidecar?.url).toBe("http://127.0.0.1:18790");
    expect(result.sidecar?.autoStart).toBe(true);
  });

  it("rejects unknown provider", () => {
    const input = {
      engines: {
        bad: { provider: "google" },
      },
    };
    expect(() => TranslationBridgeSchema.parse(input)).toThrow();
  });

  it("rejects direction language codes that are too short", () => {
    const input = {
      rules: [
        {
          contact: "user",
          channel: "whatsapp",
          inbound: { from: "x", to: "en", engine: "e" },
          outbound: { from: "en", to: "ro", engine: "e" },
        },
      ],
    };
    expect(() => TranslationBridgeSchema.parse(input)).toThrow();
  });

  it("rejects direction language codes that are too long", () => {
    const input = {
      rules: [
        {
          contact: "user",
          channel: "whatsapp",
          inbound: { from: "toolong", to: "en", engine: "e" },
          outbound: { from: "en", to: "ro", engine: "e" },
        },
      ],
    };
    expect(() => TranslationBridgeSchema.parse(input)).toThrow();
  });

  it("rejects extra keys on strict schemas", () => {
    const input = {
      engines: {
        e: { provider: "nllb", unknownField: true },
      },
    };
    expect(() => TranslationBridgeSchema.parse(input)).toThrow();
  });

  it("accepts text+voice type", () => {
    const result = TranslationBridgeSchema.parse({
      rules: [
        {
          contact: "user",
          channel: "telegram",
          type: "text+voice",
          inbound: { from: "ru", to: "en", engine: "e" },
          outbound: { from: "en", to: "ru", engine: "e" },
        },
      ],
    });
    expect(result.rules[0].type).toBe("text+voice");
  });
});
