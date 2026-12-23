import { DownloadError, type DownloadResult, type MediaOption } from "../types";
import { fetchHtml, fetchJson, isProxyable, BROWSER_UA } from "../net";
import { decodeEntities } from "../util";

type PlayInfo = {
  code?: number;
  message?: string;
  data?: {
    quality?: number;
    accept_description?: string[];
    durl?: Array<{ url?: string; backup_url?: string[]; size?: number; length?: number }>;
  };
};

const QUALITY_LABEL: Record<number, string> = {
  16: "360P",
  32: "480P",
  64: "720P",
  80: "1080P",
};

function findBvid(url: string): string | null {
  const match = /(BV[0-9A-Za-z]{10})/.exec(url);
  return match ? match[1] : null;
}

function parseText(html: string, pattern: RegExp): string | undefined {
  const match = pattern.exec(html);
  if (!match) return undefined;
  try {
    return JSON.parse(`"${match[1]}"`) as string;
  } catch {
    return match[1];
  }
}

/**
 * Bilibili menyajikan halaman video publik yang memuat `cid`, lalu endpoint
 * playurl HTML5 mengembalikan MP4 dengan suara (hingga 720P) tanpa kunci API.
 */
export async function bilibiliAdapter(url: string, timeoutMs = 9000): Promise<DownloadResult> {
  let target = url;
  let bvid = findBvid(target);

  if (!bvid) {
    // Tautan pendek b23.tv diarahkan ke halaman video; ikuti pengalihannya.
    const host = (() => {
      try {
        return new URL(url).hostname.toLowerCase();
      } catch {
        return "";
      }
    })();
    if (host.endsWith("b23.tv")) {
      const resolved = await fetchHtml(url, { timeoutMs: Math.min(timeoutMs, 6000), maxBytes: 60_000 });
      target = resolved.finalUrl;
      bvid = findBvid(target);
    }
  }

  if (!bvid) {
    throw new DownloadError(
      "ID video Bilibili (BV…) tidak ditemukan di tautan.",
      "unsupported",
      422,
      "Gunakan tautan video, bukan halaman beranda, profil, atau bangumi.",
    );
  }

  const pageUrl = `https://www.bilibili.com/video/${bvid}/`;
  const { html } = await fetchHtml(pageUrl, { timeoutMs, maxBytes: 600_000 });

  const cid = /"cid":(\d{5,})/.exec(html)?.[1];
  if (!cid) {
    throw new DownloadError(
      "Bilibili tidak memberi data video publik untuk tautan ini.",
      "not_found",
      404,
      "Video mungkin sudah dihapus, dibatasi wilayah, atau butuh login.",
    );
  }

  const rawTitle = /<title[^>]*>([\s\S]{1,200}?)<\/title>/i.exec(html)?.[1] ?? "";
  const title =
    decodeEntities(rawTitle)
      .replace(/_哔哩哔哩_bilibili\s*$/i, "")
      .replace(/\s+/g, " ")
      .trim() || "Video Bilibili";
  const author = parseText(html, /"owner":\{"mid":\d+,"name":"((?:[^"\\]|\\.)*)"/);
  const coverMatch =
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html) ??
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i.exec(html);
  const thumbnail = coverMatch?.[1]?.replace(/@[^/]+$/, "");
  const duration = Number(/"duration":(\d{1,6})/.exec(html)?.[1] ?? "0");

  const play = await fetchJson<PlayInfo>(
    `https://api.bilibili.com/x/player/playurl?bvid=${bvid}&cid=${cid}&qn=64&fnval=0&platform=html5&high_quality=1`,
    {
      timeoutMs,
      headers: {
        "user-agent": BROWSER_UA,
        referer: pageUrl,
        origin: "https://www.bilibili.com",
      },
    },
  );

  if (play.code !== 0 || !play.data?.durl?.length) {
    throw new DownloadError(
      play.message || "Bilibili menolak permintaan berkas video.",
      "unsupported",
      422,
    );
  }

  const quality = QUALITY_LABEL[play.data.quality ?? 64] ?? "720P";
  const options: MediaOption[] = [];

  play.data.durl.slice(0, 3).forEach((part, index) => {
    const candidates = [part.url, ...(part.backup_url ?? [])].filter(
      (candidate): candidate is string => Boolean(candidate && /^https?:\/\//i.test(candidate)),
    );
    if (candidates.length === 0) return;
    const chosen = candidates.find((candidate) => isProxyable(candidate)) ?? candidates[0];
    options.push({
      id: `video-${index + 1}`,
      label: play.data?.durl?.length && play.data.durl.length > 1 ? `Video bagian ${index + 1}` : `Video ${quality}`,
      format: "mp4",
      quality,
      sizeBytes: part.size,
      url: chosen,
      proxy: isProxyable(chosen),
    });
  });

  if (options.length === 0) {
    throw new DownloadError("Bilibili tidak mengembalikan tautan media.", "provider_down", 502);
  }

  return {
    platform: "bilibili",
    provider: "bilibili",
    providerLabel: "Bilibili",
    title,
    author,
    thumbnail: thumbnail || undefined,
    durationSec: duration > 0 ? duration : undefined,
    sourceUrl: url,
    options,
    note: "Berkas Bilibili bertanda tangan dan berlaku sementara. Unduh sekarang sebelum kedaluwarsa.",
    previewOnly: false,
  };
}
