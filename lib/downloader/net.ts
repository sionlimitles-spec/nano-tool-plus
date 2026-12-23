import { DownloadError } from "./types";

export const BROWSER_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36";

const PRIVATE_V4 =
  /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/;

const BLOCKED_NAMES = ["localhost", "0.0.0.0", "[::1]", "::1", "metadata.google.internal"];

/**
 * Hanya URL http(s) publik yang boleh dipanggil. Worker tidak punya jaringan
 * internal, tapi penjagaan ini tetap perlu supaya route tidak menjadi alat
 * pemindai alamat lokal di mesin lain.
 */
export function assertPublicUrl(raw: string): URL {
  if (!raw || raw.length > 2048) {
    throw new DownloadError("Tautan terlalu panjang atau kosong.", "invalid_url", 400);
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new DownloadError("Format tautan tidak valid.", "invalid_url", 400);
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new DownloadError("Hanya tautan http dan https yang didukung.", "invalid_url", 400);
  }

  const host = url.hostname.toLowerCase().replace(/\.$/, "");

  if (!host.includes(".") || BLOCKED_NAMES.includes(host) || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new DownloadError("Alamat lokal tidak boleh diakses.", "blocked_url", 400);
  }
  if (PRIVATE_V4.test(host)) {
    throw new DownloadError("Alamat jaringan privat tidak boleh diakses.", "blocked_url", 400);
  }
  if (host.startsWith("[") || host.includes(":")) {
    // IPv6 literal: tolak semua, tautan publik yang wajar memakai nama domain.
    throw new DownloadError("Alamat IPv6 langsung tidak didukung.", "blocked_url", 400);
  }
  if (url.port && url.port !== "80" && url.port !== "443") {
    throw new DownloadError("Port tautan tidak didukung.", "blocked_url", 400);
  }

  return url;
}

type FetchOptions = {
  timeoutMs?: number;
  headers?: Record<string, string>;
  method?: "GET" | "POST";
  body?: unknown;
  maxBytes?: number;
};

function abortLater(timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return { controller, clear: () => clearTimeout(timer) };
}

function networkError(error: unknown, label: string): DownloadError {
  if (error instanceof DownloadError) return error;
  if (error instanceof Error && error.name === "AbortError") {
    return new DownloadError(`${label} tidak merespons tepat waktu.`, "provider_down", 504);
  }
  return new DownloadError(
    error instanceof Error ? `${label}: ${error.message}` : `${label} tidak bisa dihubungi.`,
    "provider_down",
    502,
  );
}

/** Baca body dengan batas ukuran supaya halaman raksasa tidak menghabiskan memori. */
async function readCapped(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      text += decoder.decode(value, { stream: true });
      if (total >= maxBytes) {
        await reader.cancel().catch(() => undefined);
        break;
      }
    }
  } finally {
    reader.releaseLock?.();
  }
  return text + decoder.decode();
}

export async function fetchJson<T>(url: string, options: FetchOptions = {}): Promise<T> {
  const { timeoutMs = 9000, headers = {}, method = "GET", body } = options;
  const { controller, clear } = abortLater(timeoutMs);

  try {
    const response = await fetch(url, {
      method,
      headers: {
        accept: "application/json",
        ...(body === undefined ? {} : { "content-type": "application/json" }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
      redirect: "follow",
    });

    const text = await readCapped(response, 1_500_000);

    if (response.status === 429) {
      throw new DownloadError("Penyedia sedang membatasi permintaan. Coba lagi sebentar.", "rate_limited", 429);
    }

    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      if (!response.ok) {
        throw new DownloadError(`Penyedia menjawab HTTP ${response.status}.`, "provider_down", 502);
      }
      throw new DownloadError("Jawaban penyedia bukan JSON.", "provider_down", 502);
    }

    if (!response.ok) {
      const detail =
        parsed && typeof parsed === "object"
          ? String(
              (parsed as Record<string, unknown>).error ??
                (parsed as Record<string, unknown>).msg ??
                (parsed as Record<string, unknown>).message ??
                "",
            )
          : "";
      throw new DownloadError(
        detail || `Penyedia menjawab HTTP ${response.status}.`,
        response.status === 404 ? "not_found" : "provider_down",
        502,
      );
    }

    return parsed as T;
  } catch (error) {
    throw networkError(error, "Penyedia");
  } finally {
    clear();
  }
}

const CHALLENGE_PATTERN = /<title>\s*(Client Challenge|Just a moment\.{0,3}|Attention Required)[^<]*<\/title>/i;

export async function fetchHtml(
  url: string,
  options: FetchOptions = {},
): Promise<{ html: string; finalUrl: string; status: number }> {
  const { timeoutMs = 9000, maxBytes = 500_000 } = options;

  // Sebagian situs (mis. Bandcamp) kadang menyajikan halaman "Client Challenge"
  // secara acak; percobaan ulang singkat biasanya langsung mendapat halaman asli.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { controller, clear } = abortLater(timeoutMs);

    try {
      const response = await fetch(url, {
        headers: {
          "user-agent": BROWSER_UA,
          accept: "text/html",
          "accept-language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
        },
        signal: controller.signal,
        cache: "no-store",
        redirect: "follow",
      });

      if (response.status === 404) {
        throw new DownloadError("Halaman tidak ditemukan di platform tersebut.", "not_found", 404);
      }
      if (!response.ok) {
        throw new DownloadError(
          `Platform menjawab HTTP ${response.status}. Biasanya karena proteksi bot.`,
          "provider_down",
          502,
        );
      }

      const html = await readCapped(response, maxBytes);
      if (attempt < 2 && CHALLENGE_PATTERN.test(html.slice(0, 4000))) {
        await new Promise((resolve) => setTimeout(resolve, 180 + attempt * 140));
        continue;
      }
      return { html, finalUrl: response.url || url, status: response.status };
    } catch (error) {
      throw networkError(error, "Platform");
    } finally {
      clear();
    }
  }

  throw new DownloadError("Platform terus menyajikan halaman verifikasi.", "provider_down", 502);
}

const PROXY_SUFFIXES = [
  "tiktokcdn.com",
  "tiktokcdn-us.com",
  "tiktokcdn-eu.com",
  "tiktokv.com",
  "tikwm.com",
  "ibyteimg.com",
  "byteoversea.com",
  "cdninstagram.com",
  "fbcdn.net",
  "googlevideo.com",
  "ytimg.com",
  "sndcdn.com",
  "pinimg.com",
  "bilivideo.com",
  "hdslb.com",
  "twimg.com",
  "mzstatic.com",
  "scdn.co",
  "bcbits.com",
  "pximg.net",
  "bilivideo.cn",
  "akamaized.net",
];

/** Hanya CDN media yang dikenal yang boleh dilewatkan proxy unduhan. */
export function isProxyable(raw: string | undefined): boolean {
  if (!raw) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const host = url.hostname.toLowerCase();
  return PROXY_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}

export function proxyUrl(raw: string, filename?: string): string {
  const params = new URLSearchParams({ u: raw });
  if (filename) params.set("n", filename);
  return `/api/downloader/file?${params.toString()}`;
}
