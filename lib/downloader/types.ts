import type { PlatformId } from "./platforms";

export type MediaFormat = "mp4" | "webm" | "mp3" | "m4a" | "jpg" | "png";

export type MediaOption = {
  id: string;
  label: string;
  format: MediaFormat;
  url: string;
  quality?: string;
  /** Ukuran berkas bila penyedia memberi tahu. */
  sizeBytes?: number;
  /** Aman diunduh lewat proxy /api/downloader/file (tanpa masalah CORS). */
  proxy: boolean;
};

export type DownloadResult = {
  platform: PlatformId | null;
  /** Nama adapter yang menjawab: mis. fxtwitter, bilibili, bandcamp, oembed, direct. */
  provider: string;
  providerLabel: string;
  title: string;
  author?: string;
  thumbnail?: string;
  durationSec?: number;
  description?: string;
  sourceUrl: string;
  options: MediaOption[];
  /** Catatan keterbatasan yang perlu dibaca pengguna. */
  note?: string;
  /** true bila tidak ada berkas media, hanya preview. */
  previewOnly: boolean;
  /** Hanya terisi saat permintaan memakai `debug: true`. */
  attempts?: Array<{ adapter: string; code: string; message: string }>;
};

export type DownloadErrorBody = {
  error: string;
  code:
    | "invalid_url"
    | "blocked_url"
    | "unsupported"
    | "rate_limited"
    | "provider_down"
    | "not_found"
    | "internal";
  platform?: PlatformId | null;
  hint?: string;
};

export class DownloadError extends Error {
  code: DownloadErrorBody["code"];
  status: number;
  hint?: string;

  constructor(message: string, code: DownloadErrorBody["code"], status = 502, hint?: string) {
    super(message);
    this.name = "DownloadError";
    this.code = code;
    this.status = status;
    this.hint = hint;
  }
}
