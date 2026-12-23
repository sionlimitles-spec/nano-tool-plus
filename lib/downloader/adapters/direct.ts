import type { DownloadResult, MediaFormat, MediaOption } from "../types";
import { isProxyable } from "../net";

const FORMATS: Array<{ pattern: RegExp; format: MediaFormat }> = [
  { pattern: /\.(mp4|m4v)(?:$|\?)/i, format: "mp4" },
  { pattern: /\.webm(?:$|\?)/i, format: "webm" },
  { pattern: /\.mp3(?:$|\?)/i, format: "mp3" },
  { pattern: /\.m4a(?:$|\?)/i, format: "m4a" },
  { pattern: /\.(jpg|jpeg)(?:$|\?)/i, format: "jpg" },
  { pattern: /\.png(?:$|\?)/i, format: "png" },
];

export function isDirectMedia(url: string): MediaFormat | null {
  let path = url;
  try {
    path = new URL(url).pathname + new URL(url).search;
  } catch {
    return null;
  }
  return FORMATS.find((entry) => entry.pattern.test(path))?.format ?? null;
}

/** Tautan yang sudah menunjuk berkas media: tidak perlu API apa pun. */
export function directAdapter(url: string, platform: DownloadResult["platform"]): DownloadResult | null {
  const format = isDirectMedia(url);
  if (!format) return null;

  let name = "media";
  try {
    const parsed = new URL(url);
    name = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() ?? "media");
  } catch {
    // pakai nama default
  }

  const options: MediaOption[] = [
    {
      id: "direct",
      label: format === "mp3" || format === "m4a" ? "Berkas audio" : format === "jpg" || format === "png" ? "Berkas gambar" : "Berkas video",
      format,
      url,
      proxy: isProxyable(url),
    },
  ];

  return {
    platform,
    provider: "direct",
    providerLabel: "Tautan langsung",
    title: name,
    sourceUrl: url,
    options,
    note: "Tautan ini sudah berupa berkas media, jadi diteruskan apa adanya.",
    previewOnly: false,
  };
}
