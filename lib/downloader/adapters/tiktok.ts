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
  data?: TikwmData | TikwmData[];
};

/**
 * TikWM memberi tautan CDN tanpa watermark tanpa perlu kunci API. Ini satu-
 * satunya adapter "unduh penuh" yang aktif secara bawaan.
 */
export async function tiktokAdapter(url: string, timeoutMs = 9000): Promise<DownloadResult> {
  const endpoint = `https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`;
  const payload = await fetchJson<TikwmResponse>(endpoint, {
    timeoutMs,
    headers: {
      "user-agent":
        "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36",
      referer: "https://www.tikwm.com/",
    },
  });

  const data = Array.isArray(payload.data) ? payload.data[0] : payload.data;

  if (!payload || payload.code !== 0 || !data) {
    throw new DownloadError(
      payload?.msg?.trim() || "TikTok menolak tautan ini.",
      "unsupported",
      422,
      "Pastikan tautan mengarah ke video publik, bukan profil, komentar, atau siaran langsung.",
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
