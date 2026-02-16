import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { detectLanguage, translateWithDeepL, translateWithSidecar } from "./client.js";

describe("translateWithSidecar", () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts to sidecar /translate and returns translated text", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ translated: "Hello" }),
    });

    const result = await translateWithSidecar("Salut", "ro", "en");
    expect(result).toBe("Hello");
    expect(mockFetch).toHaveBeenCalledWith("http://127.0.0.1:18790/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Salut", src: "ro", tgt: "en" }),
    });
  });

  it("uses custom sidecar URL when provided", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ translated: "Hi" }),
    });

    await translateWithSidecar("Hola", "es", "en", "http://custom:1234");
    expect(mockFetch).toHaveBeenCalledWith("http://custom:1234/translate", expect.any(Object));
  });

  it("throws on non-ok response", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
    });

    await expect(translateWithSidecar("test", "en", "ro")).rejects.toThrow(
      "Sidecar translation failed: 500 Internal Server Error",
    );
  });
});

describe("translateWithDeepL", () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts to DeepL API and returns translated text", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ translations: [{ text: "Buna ziua" }] }),
    });

    const result = await translateWithDeepL("Hello", "en", "ro", "api-key-123");
    expect(result).toBe("Buna ziua");
    expect(mockFetch).toHaveBeenCalledWith("https://api-free.deepl.com/v2/translate", {
      method: "POST",
      headers: {
        Authorization: "DeepL-Auth-Key api-key-123",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: ["Hello"],
        source_lang: "EN",
        target_lang: "RO",
      }),
    });
  });

  it("maps language codes to uppercase DeepL format", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ translations: [{ text: "Hallo" }] }),
    });

    await translateWithDeepL("Hello", "en", "de", "key");
    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.source_lang).toBe("EN");
    expect(body.target_lang).toBe("DE");
  });

  it("throws on non-ok response", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 403,
      statusText: "Forbidden",
    });

    await expect(translateWithDeepL("test", "en", "ro", "bad-key")).rejects.toThrow(
      "DeepL translation failed: 403 Forbidden",
    );
  });
});

describe("detectLanguage", () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts to sidecar /detect and returns detected language", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ lang: "ro", confidence: 0.97 }),
    });

    const result = await detectLanguage("Buna ziua");
    expect(result).toBe("ro");
    expect(mockFetch).toHaveBeenCalledWith("http://127.0.0.1:18790/detect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Buna ziua" }),
    });
  });

  it("uses custom sidecar URL when provided", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ lang: "en", confidence: 0.95 }),
    });

    await detectLanguage("Hello", "http://custom:5555");
    expect(mockFetch).toHaveBeenCalledWith("http://custom:5555/detect", expect.any(Object));
  });

  it("throws on non-ok response", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 503,
      statusText: "Service Unavailable",
    });

    await expect(detectLanguage("test")).rejects.toThrow(
      "Language detection failed: 503 Service Unavailable",
    );
  });
});
