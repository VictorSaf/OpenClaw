// src/auto-reply/reply/commands-translate.ts
import type { CommandHandler } from "./commands-types.js";
import { logVerbose } from "../../globals.js";

export const handleRetranslateCommand: CommandHandler = async (params, allowTextCommands) => {
  if (!allowTextCommands) {
    return null;
  }

  const normalized = params.command.commandBodyNormalized;
  if (normalized !== "/retranslate" && !normalized.startsWith("/retranslate ")) {
    return null;
  }

  const cfg = params.cfg;
  const bridgeConfig = cfg.translationBridge;
  if (!bridgeConfig?.enabled) {
    return { reply: { text: "Translation bridge is not enabled." }, shouldContinue: false };
  }

  const ctx = params.ctx;
  const contactId = ctx.From ?? "";

  try {
    const { getLastInboundOriginal } = await import("../../translation/bridge.js");
    const originalBody = getLastInboundOriginal(contactId);
    if (!originalBody) {
      return { reply: { text: "No inbound message to re-translate." }, shouldContinue: false };
    }

    const channelId = (ctx.OriginatingChannel ?? ctx.Surface ?? ctx.Provider ?? "").toLowerCase();

    const { findTranslationRule } = await import("../../translation/rule-matcher.js");
    const rule = findTranslationRule(
      bridgeConfig.rules,
      contactId,
      channelId as "whatsapp" | "telegram",
    );
    if (!rule) {
      return { reply: { text: "No translation rule for this contact." }, shouldContinue: false };
    }

    const qualityDirection = { ...rule.inbound, engine: "quality" };

    const { translateForRule } = await import("../../translation/router.js");
    const retranslated = await translateForRule(originalBody, qualityDirection, bridgeConfig);
    logVerbose(
      `translation-bridge: retranslate [quality] "${originalBody.slice(0, 40)}..." \u2192 "${retranslated.slice(0, 40)}..."`,
    );

    return {
      reply: { text: `Re-translated (quality):\n${retranslated}` },
      shouldContinue: false,
    };
  } catch (err) {
    logVerbose(`translation-bridge: retranslate failed: ${String(err)}`);
    return {
      reply: { text: `Re-translation failed: ${String(err)}` },
      shouldContinue: false,
    };
  }
};
