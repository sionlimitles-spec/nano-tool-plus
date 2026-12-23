import { DownloadError, type DownloadResult, type MediaOption } from "../types";
import { fetchJson, isProxyable, BROWSER_UA } from "../net";

type PixivIllust = {
  error?: boolean;
  message?: string;
  body?: {
    illustId?: string;
    illustTitle?: string;
    illustType?: number;
    userName?: string;
    userId?: string;
    pageCount?: number;
    description?: string;
    urls?: { original?: string | null; regular?: string | null; small?: string | null };
  };
};

export function pixivId(url: string): string | null {
  const match =
    /\/artworks\/(\d{5,})/.exec(url) ??
    /\/i\/(\d{5,})/.exec(url) ??
    /[?&]illust_id=(\d{5,})/.exec(url);
  return match ? match[1] : null;
}

/**
 * Endpoint AJAX publik Pixiv memberi metadata dan URL gambar asli untuk karya
 * yang terbuka untuk tamu. Karya multi-halaman dan karya terbatas tetap butuh
 * login, jadi hasilnya preview yang jujur.
 */
export async function pixivAdapter(url: string, timeoutMs = 8000): Promise<DownloadResult> {
  const id = pixivId(url);
  if (!id) {
    throw new DownloadError(
      "ID ilustrasi Pixiv tidak ditemukan di tautan.",
      "unsupported",
      422,
      "Gunakan tautan seperti https://www.pixiv.net/artworks/123…",
    );
  }

  const payload = await fetchJson<PixivIllust>(`https://www.pixiv.net/ajax/illust/${id}?lang=id`, {
    timeoutMs,
    headers: {
      "user-agent": BROWSER_UA,
      referer: `https://www.pixiv.net/artworks/${id}`,
      accept: "application/json",
    },
  });

  const body = payload.body;
  if (payload.error || !body || !body.illustTitle) {
    throw new DownloadError(
      "Pixiv tidak memberi data publik untuk karya ini.",
      "not_found",
      404,
      "Karya mungkin dihapus, dibatasi, atau butuh login.",
    );
  }

  const original = body.urls?.original;
  const singleImage = body.pageCount === 1 && body.illustType === 0 && original;
  const options: MediaOption[] = [];

  if (singleImage && original) {
    options.push({
      id: "image",
      label: "Gambar asli",
      format: /\.png(?:\?|$)/i.test(original) ? "png" : "jpg",
      url: original,
      proxy: isProxyable(original),
    });
  }

  return {
    platform: "pixiv",
    provider: "pixiv",
    providerLabel: "Pixiv",
    title: body.illustTitle,
    author: body.userName,
    description: body.description?.replace(/<[^>]+>/g, "").trim().slice(0, 160) || undefined,
    sourceUrl: url,
    options,
    note: singleImage
      ? "Gambar asli diberikan Pixiv untuk karya publik ini."
      : !body.urls?.original && !body.urls?.regular
        ? "Karya ini dibatasi untuk tamu (biasanya perlu login atau bertanda usia). Hanya metadata yang tampil."
        : "Karya multi-halaman hanya menampilkan preview; buka di Pixiv untuk melihat semuanya.",
    previewOnly: options.length === 0,
  };
}
