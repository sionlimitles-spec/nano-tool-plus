import { DownloadError, type DownloadResult } from "../types";
import { fetchHtml, fetchJson, isProxyable } from "../net";

type Oembed = {
  title?: string;
  author_name?: string;
  thumbnail_url?: string;
};

function trackId(url: string): string | null {
  const match = /\/track\/([A-Za-z0-9]{22})/.exec(url);
  return match ? match[1] : null;
}

/**
 * Halaman embed Spotify menyertakan `audioPreview.url`: cuplikan MP3 resmi
 * 30 detik. Lagu penuh memang tidak disediakan Spotify untuk pihak ketiga.
 */
export async function spotifyAdapter(url: string, timeoutMs = 8000): Promise<DownloadResult> {
  const id = trackId(url);
  if (!id) {
    throw new DownloadError(
      "Tautan ini bukan lagu Spotify tunggal.",
      "unsupported",
      422,
      "Gunakan tautan track, misalnya https://open.spotify.com/track/…",
    );
  }

  const embedUrl = `https://open.spotify.com/embed/track/${id}`;
  const [embed, meta] = await Promise.all([
    fetchHtml(embedUrl, { timeoutMs, maxBytes: 500_000 }),
    fetchJson<Oembed>(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`, {
      timeoutMs,
    }).catch(() => null),
  ]);

  const preview = /"audioPreview":\{"url":"([^"]+)"/.exec(embed.html)?.[1]?.replace(/\\u0026/g, "&");
  if (!preview) {
    throw new DownloadError(
      "Spotify tidak memberi cuplikan audio untuk lagu ini.",
      "not_found",
      404,
      "Tampilkan preview saja, atau buka lagu langsung di Spotify.",
    );
  }

  const title = meta?.title?.trim() || /"name":"([^"]+)","uri":"spotify:track/.exec(embed.html)?.[1] || "Lagu Spotify";
  const author =
    meta?.author_name?.trim() ||
    /"artists":\[\{"name":"([^"]+)"/.exec(embed.html)?.[1] ||
    undefined;
  const thumbnail = meta?.thumbnail_url;

  return {
    platform: "spotify",
    provider: "spotify-embed",
    providerLabel: "Spotify",
    title,
    author,
    thumbnail,
    durationSec: 30,
    sourceUrl: url,
    options: [
      {
        id: "preview",
        label: "Cuplikan audio 30 detik",
        format: "mp3",
        quality: "MP3",
        url: preview,
        proxy: isProxyable(preview),
      },
    ],
    note: "Cuplikan resmi 30 detik dari Spotify. Lagu penuh hanya tersedia di aplikasi Spotify.",
    previewOnly: false,
  };
}
