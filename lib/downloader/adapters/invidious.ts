import { DownloadError, type DownloadResult, type MediaFormat, type MediaOption } from "../types";
import { fetchJson, isProxyable } from "../net";

type InvStream = {
  url?: string;
  itag?: string;
  type?: string;
  qualityLabel?: string;
  container?: string;
  encoding?: string;
  audioQuality?: string;
  bitrate?: string;
  contentLength?: string;
  size?: string;
};

type InvVideo = {
  title?: string;
  author?: string;
  lengthSeconds?: number;
  formatStreams?: InvStream[];
  adaptiveFormats?: InvStream[];
};

/** Instance Invidious publik yang dicoba berurutan; yang mati dilewati. */
const DEFAULT_INSTANCES = [
  "https://yt.chocolatemoo53.com",
  "https://invidious.nerdvpn.de",
  "https://inv.nadeko.net",
];

function instances(): string[] {
  const extra = (process.env.INVIDIOUS_URLS ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return [...extra, ...DEFAULT_INSTANCES];
}

export function youtubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    const query = parsed.searchParams.get("v");
    if (query && /^[A-Za-z0-9_-]{11}$/.test(query)) return query;
    const match = /\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/.exec(parsed.pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function formatOf(stream: InvStream, fallback: MediaFormat): MediaFormat {
  const type = `${stream.type ?? ""} ${stream.container ?? ""}`.toLowerCase();
  if (type.includes("webm")) return "webm";
  if (type.includes("mp4") || type.includes("m4a")) return fallback;
  return fallback;
}

function numeric(value: string | undefined): number {
  const parsed = Number(value ?? "0");
  return Number.isFinite(parsed) ? parsed : 0;
}

function toOption(id: string, label: string, stream: InvStream, fallback: MediaFormat, quality?: string): MediaOption | null {
  if (!stream.url || !/^https?:\/\//i.test(stream.url)) return null;
  const size = numeric(stream.contentLength) || numeric(stream.size);
  return {
    id,
    label,
    format: formatOf(stream, fallback),
    quality,
    sizeBytes: size > 0 ? size : undefined,
    url: stream.url,
    proxy: isProxyable(stream.url),
  };
}

/**
 * YouTube tidak punya API unduhan resmi tanpa kunci. Instance Invidious publik
 * memberi daftar stream; pada banyak instance video dan audio terpisah, jadi
 * UI menawarkan audio saja atau video tanpa suara alih-alih menjanjikan mux.
 */
export async function invidiousAdapter(url: string, timeoutMs = 8000): Promise<DownloadResult> {
  const id = youtubeId(url);
  if (!id) {
    throw new DownloadError(
      "ID video YouTube tidak ditemukan di tautan.",
      "unsupported",
      422,
      "Gunakan tautan video, Shorts, atau youtu.be.",
    );
  }

  let video: InvVideo | null = null;
  let lastMessage = "Instance Invidious publik tidak merespons.";

  for (const base of instances()) {
    try {
      const data = await fetchJson<InvVideo>(`${base}/api/v1/videos/${id}`, {
        timeoutMs: Math.min(timeoutMs, 6000),
      });
      if (data && (data.title || data.formatStreams?.length || data.adaptiveFormats?.length)) {
        video = data;
        break;
      }
    } catch (error) {
      lastMessage = error instanceof Error ? error.message : lastMessage;
    }
  }

  if (!video) {
    throw new DownloadError(lastMessage, "provider_down", 502);
  }

  const options: MediaOption[] = [];

  // Stream muxed (video + audio) bila instance menyediakannya.
  for (const stream of (video.formatStreams ?? []).slice(0, 2)) {
    const option = toOption(
      `muxed-${options.length + 1}`,
      `Video ${stream.qualityLabel ?? ""}`.trim(),
      stream,
      "mp4",
      stream.qualityLabel,
    );
    if (option) options.push(option);
  }

  const adaptive = video.adaptiveFormats ?? [];

  // Audio terbaik: utamakan MP4/AAC (m4a) lalu WebM/Opus.
  const audio = adaptive
    .filter((stream) => /audio\//i.test(stream.type ?? "") && stream.url)
    .sort((a, b) => {
      const aM4a = /mp4|m4a/i.test(a.type ?? "") ? 1 : 0;
      const bM4a = /mp4|m4a/i.test(b.type ?? "") ? 1 : 0;
      if (aM4a !== bM4a) return bM4a - aM4a;
      return numeric(b.bitrate) - numeric(a.bitrate);
    })[0];
  if (audio) {
    const kbps = Math.round(numeric(audio.bitrate) / 1000);
    const option = toOption(
      "audio",
      formatOf(audio, "m4a") === "m4a" ? "Audio M4A" : "Audio WebM",
      audio,
      /webm/i.test(audio.type ?? "") ? "webm" : "m4a",
      kbps > 0 ? `${kbps} kbps` : undefined,
    );
    if (option) options.push(option);
  }

  // Video tanpa audio: pilih MP4 H.264 hingga 720p.
  const videoOnly = adaptive
    .filter((stream) => /video\//i.test(stream.type ?? "") && stream.url && /mp4|avc1/i.test(stream.type ?? ""))
    .sort((a, b) => {
      const rank = (label?: string) => {
        const height = Number(/(\d{3,4})p/.exec(label ?? "")?.[1] ?? "0");
        return height <= 720 ? height : 0;
      };
      return rank(b.qualityLabel) - rank(a.qualityLabel);
    })[0];
  if (videoOnly) {
    const option = toOption(
      "video-only",
      `Video ${videoOnly.qualityLabel ?? ""} (tanpa audio)`.replace(/\s+/g, " ").trim(),
      videoOnly,
      "mp4",
      videoOnly.qualityLabel,
    );
    if (option) options.push(option);
  }

  if (options.length === 0) {
    throw new DownloadError(
      "Instance publik tidak memberi stream untuk video ini.",
      "unsupported",
      422,
    );
  }

  return {
    platform: "youtube",
    provider: "invidious",
    providerLabel: "Invidious publik",
    title: video.title?.trim() || "Video YouTube",
    author: video.author,
    thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    durationSec: video.lengthSeconds && video.lengthSeconds > 0 ? video.lengthSeconds : undefined,
    sourceUrl: url,
    options: options.slice(0, 4),
    note: "Lewat instance Invidious publik. Bila hanya ada audio dan video tanpa suara, gabungkan keduanya di pemutar atau editor.",
    previewOnly: false,
  };
}
