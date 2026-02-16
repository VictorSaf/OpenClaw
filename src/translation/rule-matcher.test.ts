import { describe, expect, it } from "vitest";
import type { TranslationRule } from "./types.js";
import { findTranslationRule } from "./rule-matcher.js";

const rules: TranslationRule[] = [
  {
    contact: "+40712345678",
    channel: "whatsapp",
    type: "text",
    inbound: { from: "ro", to: "en", engine: "nllb" },
    outbound: { from: "en", to: "ro", engine: "nllb" },
  },
  {
    contact: "@greekuser",
    channel: "telegram",
    type: "text+voice",
    inbound: { from: "el", to: "en", engine: "nllb" },
    outbound: { from: "en", to: "el", engine: "nllb" },
  },
  {
    contact: "RussianUser",
    channel: "telegram",
    type: "text",
    inbound: { from: "ru", to: "en", engine: "deepl" },
    outbound: { from: "en", to: "ru", engine: "deepl" },
  },
];

describe("findTranslationRule", () => {
  it("matches by phone number stripping +", () => {
    const result = findTranslationRule(rules, "40712345678", "whatsapp");
    expect(result).toBeDefined();
    expect(result!.contact).toBe("+40712345678");
  });

  it("matches by phone number with + prefix", () => {
    const result = findTranslationRule(rules, "+40712345678", "whatsapp");
    expect(result).toBeDefined();
    expect(result!.contact).toBe("+40712345678");
  });

  it("matches by telegram chat id stripping @", () => {
    const result = findTranslationRule(rules, "greekuser", "telegram");
    expect(result).toBeDefined();
    expect(result!.contact).toBe("@greekuser");
  });

  it("matches by telegram chat id with @ prefix", () => {
    const result = findTranslationRule(rules, "@greekuser", "telegram");
    expect(result).toBeDefined();
  });

  it("matches case-insensitively", () => {
    const result = findTranslationRule(rules, "russianuser", "telegram");
    expect(result).toBeDefined();
    expect(result!.inbound.from).toBe("ru");
  });

  it("returns undefined for wrong channel", () => {
    const result = findTranslationRule(rules, "+40712345678", "telegram");
    expect(result).toBeUndefined();
  });

  it("returns undefined for unknown contact", () => {
    const result = findTranslationRule(rules, "unknownuser", "whatsapp");
    expect(result).toBeUndefined();
  });

  it("returns undefined for empty rules array", () => {
    const result = findTranslationRule([], "anyuser", "whatsapp");
    expect(result).toBeUndefined();
  });
});
