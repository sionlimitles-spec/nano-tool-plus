import type { DownloadResult, MediaFormat, MediaOption } from "../types";
import { DownloadError } from "../types";
import { fetchHtml, isProxyable } from "../net";
import { decodeEntities } from "../util";
import type { PlatformId } from "../platforms";

function metaValues(html: string, keys: string[]): string[] {
  const found: string[] = [];
  for (const key of keys) {
    const pattern = new RegExp(
      `<meta[^>]+(?:property|name|itemprop)\\s*=\\s*["']${key}["'][^>]*>`,
      "gi",
    );
    for (const tag of html.match(pattern) ?? []) {
      const content = /content\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1];
      const value = content ? decodeEntities(content).trim() : "";
      if (value && !found.includes(value)) found.push(value);
    }
  }
  return found;
}

function pageTitle(html: string): string | undefined {
  const title = /<title[^>]*>([\s\S]{1,300}?)<\/title>/i.exec(html)?.[1];
  return title ? decodeEntities(title).replace(/\s+/g, " ").trim() : undefined;
}

function guessFormat(url: string, fallback: MediaFormat): MediaFormat {
  const match = /\.(mp4|webm|mp3|m4a|jpg|jpeg|png)(?:\?|#|$)/i.exec(url);
  if (!match) return fallback;
  const ext = match[1].toLowerCase();
  return (ext === "jpeg" ? "jpg" : ext) as MediaFormat;
}

/**
 * Pembaca Open Graph: dipakai sebagai jaring pengaman untuk semua platform.
 * Banyak halaman tetap menyertakan og:title, og:image, bahkan og:video walau
 * isinya di balik JavaScript.
 */
export async function opengraphAdapter(
  url: string,
  platform: PlatformId | null,
  timeoutMs = 9000,
): Promise<DownloadResult> {
  const { html, finalUrl } = await fetchHtml(url, { timeoutMs, maxBytes: 600_000 });

  const title =
    metaValues(html, ["og:title", "twitter:title"])[0] ?? pageTitle(html) ?? "Tanpa judul";
  const description = metaValues(html, ["og:description", "twitter:description", "description"])[0];
  const site = metaValues(html, ["og:site_name"])[0];
  const thumbnail = metaValues(html, [
    "og:image:secure_url",
    "og:image",
    "twitter:image",
    "twitter:image:src",
  ])[0];

  const author =
    metaValues(html, ["article:author", "author", "og:article:author"])[0] ??
    site ??
    (() => {
      try {
        return new URL(finalUrl).hostname.replace(/^www\./, "");
      } catch {
        return undefined;
      }
    })();

  const videos = metaValues(html, [
    "og:video:secure_url",
    "og:video:url",
    "og:video",
    "twitter:player:stream",
  ]);
  const images = metaValues(html, ["og:image:secure_url", "og:image", "twitter:image"]);
  const duration = Number(metaValues(html, ["og:video:duration", "video:duration"])[0] ?? "0");

  const options: MediaOption[] = [];

  videos.slice(0, 3).forEach((video, index) => {
    if (!/^https?:\/\//i.test(video)) return;
    const format = guessFormat(video, "mp4");
    options.push({
      id: `video-${index + 1}`,
      label: index === 0 ? "Video" : `Video ${index + 1}`,
      format,
      url: video,
      proxy: isProxyable(video),
    });
  });

  if (images[0] && /^https?:\/\//i.test(images[0])) {
    options.push({
      id: "image",
      label: videos.length > 0 ? "Sampul" : "Gambar",
      format: guessFormat(images[0], "jpg"),
      url: images[0],
      proxy: isProxyable(images[0]),
    });
  }

  // Banyak platform mengembalikan halaman login/beranda dengan judul generik.
  // Lebih jujur menampilkan kegagalan daripada kartu "Instagram" tanpa isi.
  const generic = /^(tiktok\s*[-–]\s*make your day|instagram|facebook|threads|twitter|x|reddit|pinterest|weibo|bilibili|douyin|xiaohongshu|soundcloud|bandcamp|terabox|pixiv|client challenge|just a moment\.{0,3})$/i;

  if (options.length === 0 && (!title || generic.test(title.trim()))) {
    throw new DownloadError(
      "Platform tidak memberi data publik untuk tautan ini.",
      "unsupported",
      422,
      "Halaman mungkin meminta login atau memblokir server. Buka tautan langsung di aplikasinya.",
    );
  }

  return {
    platform,
    provider: "opengraph",
    providerLabel: "Meta halaman",
    title,
    author,
    thumbnail,
    durationSec: duration > 0 ? duration : undefined,
    description,
    sourceUrl: url,
    options,
    note:
      options.some((option) => option.format === "mp4")
        ? "Tautan media diambil dari metadata halaman. Kalau gagal, buka sumbernya langsung."
        : "Hanya preview. Platform ini tidak membuka berkas medianya untuk server.",
    previewOnly: !options.some((option) => option.format !== "jpg" && option.format !== "png"),
  };
}
