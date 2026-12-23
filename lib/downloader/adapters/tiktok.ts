import { DownloadError, type DownloadResult, type MediaOption } from "../types";
import { fetchJson, isProxyable } from "../net";
import { fileName } from "../util";

type TikwmAuthor = {
  unique_id?: string;
  nickname?: string;
  avatar?: string;
};

type TikwmData = {
  id?: string;
  title?: string;
  content_desc?: string;
  cover?: string;
  origin_cover?: string;
  duration?: number;
  play?: string;
  hdplay?: string;
  wmplay?: string;
  music?: string;
  size?: number;
  images?: string[];
  author?: TikwmAuthor;
  music_info?: { title?: string; author?: string };
};

type TikwmResponse = {
  code?: number;
  msg?: string;
  data?: TikwmData | TikwmData[] | null;
};

const HOSTS = ["https://www.tikwm.com/api/", "https://tikwm.com/api/"];

function isQuotaMessage(message: string | undefined): boolean {
  return Boolean(message && /limit|quota|too many|request/i.test(message));
}

/**
 * TikWM memberi tautan CDN tanpa watermark tanpa perlu kunci API. Kuota gratis
 * dihitung per IP, dan IP egress Worker dipakai bersama banyak aplikasi, jadi
 * kuota bisa habis kapan saja. Saat itu adapter melempar error yang jelas dan
 * orkestrator turun ke preview oEmbed resmi TikTok.
 */
export async function tiktokAdapter(url: string, timeoutMs = 9000): Promise<DownloadResult> {
  const query = `?url=${encodeURIComponent(url)}&hd=1`;
  let payload: TikwmResponse | null = null;
  let lastMessage = "";

  for (const host of HOSTS) {
    try {
      const response = await fetchJson<TikwmResponse>(`${host}${query}`, {
        timeoutMs,
        headers: {
          "user-agent":
            "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36",
          referer: host,
        },
      });
      payload = response;
      if (response && response.code === 0 && response.data) break;
      lastMessage = response?.msg?.trim() || lastMessage;
      if (!isQuotaMessage(lastMessage)) break;
    } catch (error) {
      lastMessage = error instanceof Error ? error.message : lastMessage;
    }
  }

  const data = Array.isArray(payload?.data) ? payload?.data[0] : payload?.data;

  if (!payload || payload.code !== 0 || !data) {
    const quota = isQuotaMessage(lastMessage);
    throw new DownloadError(
      quota
        ? "Kuota gratis API TikTok (TikWM) sedang penuh untuk server ini."
        : lastMessage || "TikTok menolak tautan ini.",
      quota ? "rate_limited" : "unsupported",
      422,
      quota
        ? "Coba lagi beberapa saat lagi."
        : "Pastikan tautan mengarah ke video publik, bukan profil, komentar, atau siaran langsung.",
    );
  }

  const title = data.title?.trim() || data.content_desc?.trim() || "Video TikTok";
  const author = data.author?.unique_id ? `@${data.author.unique_id}` : data.author?.nickname;
  const options: MediaOption[] = [];

  const images = (data.images ?? []).filter(Boolean);
  if (images.length > 0) {
    images.slice(0, 10).forEach((image, index) => {
      options.push({
        id: `image-${index + 1}`,
        label: images.length > 1 ? `Foto ${index + 1}` : "Foto",
        format: "jpg",
        url: image,
        proxy: isProxyable(image),
      });
    });
  }

  const video = data.hdplay || data.play;
  if (video) {
    options.push({
      id: "video",
      label: data.hdplay ? "Video tanpa watermark (HD)" : "Video tanpa watermark",
      format: "mp4",
      quality: data.hdplay ? "HD" : "SD",
      url: video,
      sizeBytes: data.size,
      proxy: isProxyable(video),
    });
  }

  if (data.wmplay && data.wmplay !== video) {
    options.push({
      id: "video-wm",
      label: "Video dengan watermark",
      format: "mp4",
      url: data.wmplay,
      proxy: isProxyable(data.wmplay),
    });
  }

  if (data.music) {
    options.push({
      id: "audio",
      label: "Audio MP3",
      format: "mp3",
      url: data.music,
      proxy: isProxyable(data.music),
    });
  }

  if (options.length === 0) {
    throw new DownloadError(
      "TikTok tidak mengembalikan berkas media untuk tautan ini.",
      "unsupported",
      422,
      "Coba tautan video tunggal (bukan carousel foto atau live).",
    );
  }

  return {
    platform: "tiktok",
    provider: "tikwm",
    providerLabel: "TikWM",
    title,
    author,
    thumbnail: data.cover || data.origin_cover || data.author?.avatar,
    durationSec: data.duration,
    description: data.music_info?.title ? `Audio: ${data.music_info.title}` : undefined,
    sourceUrl: url,
    options,
    note: "Tautan CDN TikTok berlaku sementara. Unduh sekarang sebelum kedaluwarsa.",
    previewOnly: false,
  };
}

export function tiktokFileName(title: string, format: string, author?: string): string {
  return fileName(title, format, author);
}

type TikmateResponse = {
  success?: boolean;
  desc?: string;
  cover?: string;
  dynamic_cover?: string;
  author_name?: string;
  author_id?: string;
  author_avatar?: string;
  create_time?: string;
};

/**
 * TikMate memberi metadata (deskripsi, sampul, penulis) tanpa kunci API. Dipakai
 * sebagai preview cadangan saat kuota TikWM habis dan oEmbed resmi TikTok
 * menolak permintaan dari server.
 */
export async function tiktokPreviewAdapter(url: string, timeoutMs = 9000): Promise<DownloadResult> {
  const payload = await fetchJson<TikmateResponse>(
    `https://api.tikmate.app/api/lookup?url=${encodeURIComponent(url)}`,
    {
      method: "POST",
      timeoutMs,
      headers: {
        "user-agent":
          "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36",
        origin: "https://tikmate.app",
        referer: "https://tikmate.app/",
      },
    },
  );

  if (!payload.success || (!payload.desc && !payload.cover)) {
    throw new DownloadError("Preview TikTok tidak tersedia untuk tautan ini.", "not_found", 404);
  }

  return {
    platform: "tiktok",
    provider: "tikmate",
    providerLabel: "TikMate",
    title: payload.desc?.trim() || "Video TikTok",
    author: payload.author_id ? `@${payload.author_id}` : payload.author_name,
    thumbnail: payload.cover || payload.dynamic_cover || payload.author_avatar,
    sourceUrl: url,
    options: [],
    note: "Preview TikTok saja. Kuota gratis TikWM untuk server ini sedang penuh, jadi berkas media belum bisa diunduh sekarang — coba lagi beberapa saat lagi.",
    previewOnly: true,
  };
}
