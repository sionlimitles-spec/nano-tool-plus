import { DownloadError, type DownloadResult, type MediaOption } from "../types";
import { fetchJson, isProxyable } from "../net";

type FxPhoto = {
  url?: string;
  width?: number;
  height?: number;
};

type FxVideo = {
  url?: string;
  thumbnail_url?: string;
  duration?: number;
  width?: number;
  height?: number;
  format?: string;
  type?: string;
};

type FxResponse = {
  code?: number;
  message?: string;
  tweet?: {
    text?: string;
    created_at?: string;
    author?: { name?: string; screen_name?: string; avatar_url?: string };
    media?: { photos?: FxPhoto[]; videos?: FxVideo[] };
  };
};

function statusId(url: string): string | null {
  const match = /\/status(?:es)?\/(\d{1,25})/.exec(url);
  return match ? match[1] : null;
}

/**
 * FxTwitter (api.fxtwitter.com) membuka data publik postingan X tanpa kunci
 * API: teks, penulis, foto resolusi penuh, dan berkas video MP4.
 */
export async function fxtwitterAdapter(url: string, timeoutMs = 8000): Promise<DownloadResult> {
  const id = statusId(url);
  if (!id) {
    throw new DownloadError(
      "ID postingan X tidak ditemukan di tautan.",
      "unsupported",
      422,
      "Gunakan tautan postingan tunggal, misalnya https://x.com/nama/status/123…",
    );
  }

  const payload = await fetchJson<FxResponse>(`https://api.fxtwitter.com/status/${id}`, {
    timeoutMs,
    headers: { "user-agent": "NanoToolPlus/0.3 (+https://github.com/sionlimitles-spec/nano-tool-plus)" },
  });

  const tweet = payload.tweet;
  if (payload.code !== 200 || !tweet) {
    throw new DownloadError(
      payload.message || "Postingan X tidak bisa dibaca.",
      payload.code === 404 ? "not_found" : "unsupported",
      422,
    );
  }

  const photos = (tweet.media?.photos ?? []).filter((photo) => photo.url);
  const videos = (tweet.media?.videos ?? []).filter((video) => video.url);
  const options: MediaOption[] = [];

  photos.slice(0, 12).forEach((photo, index) => {
    const photoUrl = photo.url as string;
    options.push({
      id: `photo-${index + 1}`,
      label: photos.length > 1 ? `Foto ${index + 1}` : "Foto",
      format: "jpg",
      quality: photo.width && photo.height ? `${photo.width}×${photo.height}` : undefined,
      url: photoUrl,
      proxy: isProxyable(photoUrl),
    });
  });

  videos.slice(0, 4).forEach((video, index) => {
    const videoUrl = video.url as string;
    const isGif = video.type === "gif";
    options.push({
      id: `video-${index + 1}`,
      label: isGif ? "GIF (MP4)" : videos.length > 1 ? `Video ${index + 1}` : "Video",
      format: "mp4",
      quality: video.height ? `${video.height}p` : undefined,
      url: videoUrl,
      proxy: isProxyable(videoUrl),
    });
  });

  if (options.length === 0) {
    throw new DownloadError(
      "Postingan ini hanya berisi teks, tanpa foto atau video.",
      "unsupported",
      422,
      "Tempel tautan postingan yang memiliki lampiran media.",
    );
  }

  const text = tweet.text?.trim() ?? "";
  const shortText = text.replace(/\s+/g, " ").slice(0, 110);
  const author = tweet.author?.screen_name
    ? tweet.author.name
      ? `${tweet.author.name} (@${tweet.author.screen_name})`
      : `@${tweet.author.screen_name}`
    : undefined;
  const firstVideoThumb = videos[0]?.thumbnail_url;

  return {
    platform: "twitter",
    provider: "fxtwitter",
    providerLabel: "FxTwitter",
    title: shortText || (author ? `Postingan ${author}` : "Postingan X"),
    author,
    thumbnail: firstVideoThumb || photos[0]?.url || tweet.author?.avatar_url,
    durationSec: videos[0]?.duration,
    description: text.length > 110 ? text.slice(0, 200) : undefined,
    sourceUrl: url,
    options,
    note: "Berkas diambil dari CDN publik X dan berlaku sementara.",
    previewOnly: false,
  };
}
