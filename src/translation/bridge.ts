/**
 * Translation bridge middleware — translates inbound/outbound messages
 * based on per-contact rules from translationBridge config.
 */
import type { TranslationBridgeConfig } from "./types.js";
import { logVerbose } from "../globals.js";
import { translateForRule } from "./router.js";
import { findTranslationRule } from "./rule-matcher.js";

/** Per-contact cache of the last inbound original body (for /retranslate). */
const _lastInboundOriginal = new Map<string, string>();

export function getLastInboundOriginal(contactId: string): string | undefined {
  return _lastInboundOriginal.get(contactId);
}

export type TranslateInboundParams = {
  body: string;
  contactId: string;
  channel: string;
  config: TranslationBridgeConfig;
};

export type TranslateInboundResult = {
  translatedBody: string;
  originalBody: string;
  rule: { from: string; to: string; engine: string };
};

export async function translateInbound(
  params: TranslateInboundParams,
): Promise<TranslateInboundResult | null> {
  const { body, contactId, channel, config } = params;
  if (!config.enabled || !body?.trim()) {
    return null;
  }

  const rule = findTranslationRule(config.rules, contactId, channel as "whatsapp" | "telegram");
  if (!rule) {
    return null;
  }

  try {
    const translated = await translateForRule(body, rule.inbound, config);
    logVerbose(
      `translation-bridge: inbound [${rule.inbound.from}→${rule.inbound.to}] "${body.slice(0, 40)}..." → "${translated.slice(0, 40)}..."`,
    );
    _lastInboundOriginal.set(contactId, body);
    return {
      translatedBody: translated,
      originalBody: body,
      rule: rule.inbound,
    };
  } catch (err) {
    logVerbose(`translation-bridge: inbound translation failed: ${String(err)}`);
    return null;
  }
}

export type TranslateOutboundParams = {
  text: string;
  contactId: string;
  channel: string;
  config: TranslationBridgeConfig;
};

export type TranslateOutboundResult = {
  translatedText: string;
  originalText: string;
  rule: { from: string; to: string; engine: string };
};

export async function translateOutbound(
  params: TranslateOutboundParams,
): Promise<TranslateOutboundResult | null> {
  const { text, contactId, channel, config } = params;
  if (!config.enabled || !text?.trim()) {
    return null;
  }

  const rule = findTranslationRule(config.rules, contactId, channel as "whatsapp" | "telegram");
  if (!rule) {
    return null;
  }

  try {
    const translated = await translateForRule(text, rule.outbound, config);
    logVerbose(
      `translation-bridge: outbound [${rule.outbound.from}→${rule.outbound.to}] "${text.slice(0, 40)}..." → "${translated.slice(0, 40)}..."`,
    );
    return {
      translatedText: translated,
      originalText: text,
      rule: rule.outbound,
    };
  } catch (err) {
    logVerbose(`translation-bridge: outbound translation failed: ${String(err)}`);
    return null;
  }
}
