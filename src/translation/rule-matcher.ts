import type { TranslationRule } from "./types.js";

function normalizeContact(contact: string): string {
  return contact.replace(/^[@+]+/, "").toLowerCase();
}

export function findTranslationRule(
  rules: TranslationRule[],
  contactId: string,
  channel: "whatsapp" | "telegram",
): TranslationRule | undefined {
  const normalizedContact = normalizeContact(contactId);
  return rules.find(
    (rule) => normalizeContact(rule.contact) === normalizedContact && rule.channel === channel,
  );
}
