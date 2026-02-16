const DEFAULT_SIDECAR_URL = "http://127.0.0.1:18790";

const DEEPL_LANG_MAP: Record<string, string> = {
  en: "EN",
  ro: "RO",
  el: "EL",
  ru: "RU",
  de: "DE",
  fr: "FR",
  es: "ES",
  it: "IT",
  pt: "PT",
  nl: "NL",
  pl: "PL",
  ja: "JA",
  zh: "ZH",
  ko: "KO",
  sv: "SV",
  da: "DA",
  fi: "FI",
  nb: "NB",
  tr: "TR",
  cs: "CS",
  hu: "HU",
  bg: "BG",
  sk: "SK",
  sl: "SL",
  lt: "LT",
  lv: "LV",
  et: "ET",
  uk: "UK",
  id: "ID",
  ar: "AR",
};

function deeplLang(code: string): string {
  return DEEPL_LANG_MAP[code.toLowerCase()] ?? code.toUpperCase();
}

export async function translateWithSidecar(
  text: string,
  src: string,
  tgt: string,
  sidecarUrl: string = DEFAULT_SIDECAR_URL,
): Promise<string> {
  const res = await fetch(`${sidecarUrl}/translate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, src, tgt }),
  });
  if (!res.ok) {
    throw new Error(`Sidecar translation failed: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as { translatedText: string };
  return data.translatedText;
}

export async function translateWithDeepL(
  text: string,
  src: string,
  tgt: string,
  apiKey: string,
): Promise<string> {
  const res = await fetch("https://api-free.deepl.com/v2/translate", {
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: [text],
      source_lang: deeplLang(src),
      target_lang: deeplLang(tgt),
    }),
  });
  if (!res.ok) {
    throw new Error(`DeepL translation failed: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as { translations: Array<{ text: string }> };
  return data.translations[0].text;
}

export async function detectLanguage(
  text: string,
  sidecarUrl: string = DEFAULT_SIDECAR_URL,
): Promise<string> {
  const res = await fetch(`${sidecarUrl}/detect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    throw new Error(`Language detection failed: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as { detectedLanguage: string };
  return data.detectedLanguage;
}
