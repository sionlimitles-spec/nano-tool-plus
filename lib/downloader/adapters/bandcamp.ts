import { DownloadError, type DownloadResult } from "../types";
import { fetchHtml, isProxyable } from "../net";
import { decodeEntities } from "../util";

type Tralbum = {
  current?: { title?: string; album_title?: string };
  artist?: string;
  trackinfo?: Array<{
    title?: string;
    duration?: number;
    file?: Record<string, string>;
  }>;
};

function metaContent(html: string, property: string): string | undefined {
  const pattern = new RegExp(
    `<meta[^>]+(?:property|name)\\s*=\\s*["']${property}["'][^>]*>`,
    "i",
  );
  const tag = pattern.exec(html)?.[0];
  if (!tag) return undefined;
  const content = /content\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1];
  return content ? decodeEntities(content).trim() : undefined;
}

/**
 * Halaman lagu Bandcamp memuat JSON `data-tralbum` berisi URL MP3 128 kbps
 * untuk lagu yang bisa diputar publik. Tidak perlu kunci API.
 */
export async function bandcampAdapter(url: string, timeoutMs = 9000): Promise<DownloadResult> {
  let html = "";
  let raw: string | undefined;
  // Halaman challenge Fastly bisa muncul acak; coba lagi beberapa kali.
  for (let attempt = 0; attempt < 3; attempt++) {
    const page = await fetchHtml(url, { timeoutMs, maxBytes: 700_000 });
    html = page.html;
    raw = /data-tralbum="([^"]+)"/.exec(html)?.[1];
    if (raw) break;
  }
  if (!raw) {
    throw new DownloadError(
      "Halaman Bandcamp ini tidak memuat pemutar lagu.",
      "unsupported",
      422,
      "Gunakan tautan lagu atau album yang bisa diputar di Bandcamp.",
    );
  }

  let tralbum: Tralbum;
  try {
    tralbum = JSON.parse(decodeEntities(raw)) as Tralbum;
  } catch {
    throw new DownloadError("Data pemutar Bandcamp tidak bisa dibaca.", "provider_down", 502);
  }

  const track = tralbum.trackinfo?.[0];
  const file = track?.file ?? {};
  const audioUrl = file["mp3-128"] || file["mp3-v0"] || file["mp3-320"];
  if (!audioUrl) {
    throw new DownloadError(
      "Lagu ini tidak menyediakan pemutaran publik di Bandcamp.",
      "unsupported",
      422,
      "Banyak lagu hanya bisa diputar setelah dibeli atau didukung artisnya.",
    );
  }

  const ogTitle = metaContent(html, "og:title") ?? "";
  const [ogName, ogArtist] = ogTitle.split(/,\s+by\s+/i);
  const embedRaw = /data-embed="([^"]+)"/.exec(html)?.[1];
  let embedArtist: string | undefined;
  if (embedRaw) {
    try {
      const embed = JSON.parse(decodeEntities(embedRaw)) as { artist?: string };
      embedArtist = embed.artist;
    } catch {
      // abaikan; nama artis masih bisa diambil dari og:title
    }
  }
  const album = metaContent(html, "og:description")?.replace(/^from the album\s+/i, "").trim();
  const image = metaContent(html, "og:image");

  return {
    platform: "bandcamp",
    provider: "bandcamp",
    providerLabel: "Bandcamp",
    title: track?.title?.trim() || ogName?.trim() || "Lagu Bandcamp",
    author: tralbum.artist || embedArtist || ogArtist?.trim(),
    thumbnail: image,
    durationSec: track?.duration,
    description: album || undefined,
    sourceUrl: url,
    options: [
      {
        id: "audio",
        label: "Audio MP3 128 kbps",
        format: "mp3",
        quality: file["mp3-v0"] || file["mp3-320"] ? "tinggi" : "128 kbps",
        url: audioUrl,
        proxy: isProxyable(audioUrl),
      },
    ],
    note: "MP3 dari pemutar publik Bandcamp. Beli rilisan aslinya untuk mendukung artis dan kualitas terbaik.",
    previewOnly: false,
  };
}
