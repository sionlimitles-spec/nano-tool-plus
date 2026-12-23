import { DownloadError, type DownloadResult, type MediaFormat, type MediaOption } from "../types";
import { fetchJson, isProxyable } from "../net";
import type { PlatformId } from "../platforms";

type CobaltPicker = {
  type?: string;
  url?: string;
  thumbail?: string;
  thumbnail?: string;
};

type CobaltResponse = {
  status?: string;
  url?: string;
  filename?: string;
  audio?: string;
  picker?: CobaltPicker[];
  error?: { code?: string; context?: Record<string, unknown> } | string;
};

/**
 * Cobalt hanya dipakai bila operator mengisi COBALT_API_URL (instance sendiri
 * atau berlangganan). Tanpa itu, semua platform ditangani adapter publik.
 */
export function cobaltConfig(): { url: string; key?: string } | null {
  const url = (process.env.COBALT_API_URL ?? "").trim();
  if (!url) return null;
  return { url, key: (process.env.COBALT_API_KEY ?? "").trim() || undefined };
}

/** Platform yang secara historis ditangani Cobalt dengan baik. */
export const COBALT_PLATFORMS: PlatformId[] = [
  "tiktok",
  "instagram",
  "youtube",
  "twitter",
  "bilibili",
  "douyin",
  "pinterest",
  "facebook",
  "reddit",
  "soundcloud",
];

function extensionOf(url: string, fallback: MediaFormat): MediaFormat {
  const match = /\.(mp4|webm|mp3|m4a|jpg|jpeg|png)(?:\?|$)/i.exec(url);
  if (!match) return fallback;
  const ext = match[1].toLowerCase();
  if (ext === "jpeg") return "jpg";
  return ext as MediaFormat;
}

function formatFromType(type: string | undefined): MediaFormat {
  switch (type) {
    case "audio":
      return "mp3";
    case "image":
      return "jpg";
    case "gif":
      return "webm";
    default:
      return "mp4";
  }
}

export async function cobaltAdapter(url: string, platform: PlatformId, timeoutMs = 10000): Promise<DownloadResult> {
  const config = cobaltConfig();
  if (!config) {
    throw new DownloadError(
      "Cobalt tidak dikonfigurasi di server ini.",
      "unsupported",
      501,
      "Tanpa Cobalt, tautan tetap dicoba lewat adapter publik dan preview.",
    );
  }

  const payload = await fetchJson<CobaltResponse>(config.url, {
    method: "POST",
    timeoutMs,
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      ...(config.key ? { authorization: `Api-Key ${config.key}` } : {}),
    },
    body: {
      url,
      videoQuality: "1080",
      audioFormat: "mp3",
      downloadMode: "auto",
      filenameStyle: "basic",
    },
  });

  if (payload.status === "error") {
    const errorCode =
      typeof payload.error === "string" ? payload.error : (payload.error?.code ?? "unknown");
    const messages: Record<string, string> = {
      "api.rate-limit": "Instance Cobalt sedang membatasi permintaan.",
      "api.auth": "Instance Cobalt menolak kunci API.",
      "content.video.unavailable": "Media tidak tersedia publik di platform ini.",
      "content.region": "Media dibatasi wilayah.",
      "link.unsupported": "Tautan belum didukung Cobalt.",
    };
    throw new DownloadError(
      messages[errorCode] ?? `Cobalt menolak permintaan (${errorCode}).`,
      errorCode === "api.rate-limit" ? "rate_limited" : "unsupported",
      errorCode === "api.rate-limit" ? 429 : 422,
    );
  }

  const options: MediaOption[] = [];

  if (payload.picker && payload.picker.length > 0) {
    payload.picker.slice(0, 12).forEach((item, index) => {
      if (!item.url) return;
      const format = formatFromType(item.type);
      options.push({
        id: `picker-${index + 1}`,
        label:
          item.type === "audio"
            ? "Audio"
            : item.type === "image"
              ? `Gambar ${index + 1}`
              : `Berkas ${index + 1}`,
        format,
        url: item.url,
        proxy: isProxyable(item.url),
      });
    });
  }

  const direct = payload.url;
  if (direct) {
    const format = extensionOf(direct, "mp4");
    options.push({
      id: "primary",
      label: format === "mp3" || format === "m4a" ? "Audio" : "Video",
      format,
      url: direct,
      quality: /1080/.test(payload.filename ?? "") ? "1080p" : undefined,
      proxy: isProxyable(direct),
    });
  }

  if (payload.audio && payload.audio !== direct) {
    options.push({
      id: "audio",
      label: "Audio MP3",
      format: "mp3",
      url: payload.audio,
      proxy: isProxyable(payload.audio),
    });
  }

  if (options.length === 0) {
    throw new DownloadError("Cobalt tidak mengembalikan tautan media.", "provider_down", 502);
  }

  return {
    platform,
    provider: "cobalt",
    providerLabel: "Cobalt",
    title: payload.filename?.replace(/\.[a-z0-9]+$/i, "") || "Media",
    sourceUrl: url,
    options,
    note: "Berkas diteruskan langsung dari instance Cobalt milik operator.",
    previewOnly: false,
  };
}
