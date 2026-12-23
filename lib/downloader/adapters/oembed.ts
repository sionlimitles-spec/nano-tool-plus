import { DownloadError, type DownloadResult, type MediaOption } from "../types";
import { fetchJson, isProxyable } from "../net";
import type { PlatformId } from "../platforms";

type ItunesResult = {
  trackName?: string;
  collectionName?: string;
  artistName?: string;
  artworkUrl100?: string;
  artworkUrl600?: string;
  trackTimeMillis?: number;
  previewUrl?: string;
  primaryGenreName?: string;
  releaseDate?: string;
};

type ItunesResponse = { resultCount?: number; results?: ItunesResult[] };

const OEMBED_ENDPOINTS: Partial<Record<PlatformId, (url: string) => string>> = {
  tiktok: (url) => `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`,
  youtube: (url) => `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`,
  spotify: (url) => `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`,
  soundcloud: (url) => `https://soundcloud.com/oembed?url=${encodeURIComponent(url)}&format=json`,
  pinterest: (url) => `https://www.pinterest.com/oembed.json?url=${encodeURIComponent(url)}`,
  reddit: (url) => `https://www.reddit.com/oembed?url=${encodeURIComponent(url)}`,
};

type Oembed = {
  title?: string;
  author_name?: string;
  thumbnail_url?: string;
  provider_name?: string;
  description?: string;
  html?: string;
};

export function hasOembed(platform: PlatformId | null): boolean {
  return platform === "applemusic" || Boolean(platform && OEMBED_ENDPOINTS[platform]);
}

function appleMusicId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const track = parsed.searchParams.get("i");
    if (track && /^\d{5,}$/.test(track)) return track;
    const match = /\/(\d{5,})(?:\/)?$/.exec(parsed.pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

async function appleMusic(url: string, timeoutMs: number): Promise<DownloadResult> {
  const id = appleMusicId(url);
  if (!id) {
    throw new DownloadError(
      "ID lagu Apple Music tidak ditemukan di tautan.",
      "unsupported",
      422,
      "Gunakan tautan lagu dengan parameter ?i=… atau tautan album.",
    );
  }

  let country = "us";
  try {
    const segments = new URL(url).pathname.split("/").filter(Boolean);
    if (segments[0] && segments[0].length === 2) country = segments[0].toLowerCase();
  } catch {
    // biarkan default
  }

  const data = await fetchJson<ItunesResponse>(
    `https://itunes.apple.com/lookup?id=${encodeURIComponent(id)}&country=${country}&entity=song`,
    { timeoutMs },
  );

  const item = data.results?.[0];
  if (!item) {
    throw new DownloadError("Apple Music tidak menemukan lagu ini.", "not_found", 404);
  }

  const artwork = (item.artworkUrl600 || item.artworkUrl100 || "").replace(/\/\d+x\d+bb\./, "/600x600bb.");
  const options: MediaOption[] = [];

  if (item.previewUrl) {
    options.push({
      id: "preview",
      label: "Cuplikan audio 30 detik",
      format: "m4a",
      quality: "AAC",
      url: item.previewUrl,
      proxy: isProxyable(item.previewUrl),
    });
  }

  return {
    platform: "applemusic",
    provider: "itunes",
    providerLabel: "iTunes",
    title: item.trackName || item.collectionName || "Apple Music",
    author: item.artistName,
    thumbnail: artwork || undefined,
    durationSec: item.trackTimeMillis ? item.trackTimeMillis / 1000 : undefined,
    description: [item.collectionName, item.releaseDate?.slice(0, 4)].filter(Boolean).join(" · ") || undefined,
    sourceUrl: url,
    options,
    note: "Apple Music hanya membuka cuplikan resmi. Lagu penuh memerlukan langganan.",
    previewOnly: options.length === 0,
  };
}

export async function oembedAdapter(
  url: string,
  platform: PlatformId,
  timeoutMs = 9000,
): Promise<DownloadResult> {
  if (platform === "applemusic") return appleMusic(url, timeoutMs);

  const build = OEMBED_ENDPOINTS[platform];
  if (!build) {
    throw new DownloadError("Platform ini tidak punya jalur oEmbed.", "unsupported", 501);
  }

  const data = await fetchJson<Oembed>(build(url), { timeoutMs });

  // oEmbed Reddit tidak punya field title; judul ada di dalam blok HTML.
  if (platform === "reddit" && !data.title && data.html) {
    const anchor = /<a[^>]*>([\s\S]{1,300}?)<\/a>/i.exec(data.html)?.[1];
    if (anchor) data.title = anchor.replace(/<[^>]+>/g, "").trim();
  }

  if (!data.title && !data.thumbnail_url) {
    throw new DownloadError("Preview tidak tersedia untuk tautan ini.", "not_found", 404);
  }

  const labels: Partial<Record<PlatformId, string>> = {
    tiktok: "TikTok",
    youtube: "YouTube",
    spotify: "Spotify",
    soundcloud: "SoundCloud",
    pinterest: "Pinterest",
    reddit: "Reddit",
  };

  const notes: Partial<Record<PlatformId, string>> = {
    spotify: "Spotify tidak menyediakan berkas audio untuk diunduh. Buka lagu di aplikasi Spotify.",
    tiktok:
      "Preview resmi TikTok. Kuota gratis API TikWM untuk server ini sedang penuh, jadi berkas media belum bisa diunduh sekarang — coba lagi beberapa saat lagi.",
    reddit: "Reddit memblokir JSON publik dari server; judul dan penulis diambil lewat oEmbed.",
  };

  return {
    platform,
    provider: "oembed",
    providerLabel: labels[platform] ?? "oEmbed",
    title: data.title?.trim() || "Tanpa judul",
    author: data.author_name?.trim(),
    thumbnail: data.thumbnail_url,
    description: data.description,
    sourceUrl: url,
    options: [],
    note: notes[platform] ?? "Preview saja. Platform ini tidak membuka berkas medianya untuk server.",
    previewOnly: true,
  };
}
