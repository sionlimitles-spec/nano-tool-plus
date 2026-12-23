import { assertPublicUrl } from "./net";
import { DownloadError, type DownloadResult } from "./types";
import { PLATFORM_MAP, PLATFORMS, detectPlatform, normalizeUrl, type PlatformId } from "./platforms";
import { bandcampAdapter } from "./adapters/bandcamp";
import { bilibiliAdapter } from "./adapters/bilibili";
import { COBALT_PLATFORMS, cobaltAdapter, cobaltConfig } from "./adapters/cobalt";
import { directAdapter } from "./adapters/direct";
import { fxtwitterAdapter } from "./adapters/fxtwitter";
import { invidiousAdapter } from "./adapters/invidious";
import { hasOembed, oembedAdapter } from "./adapters/oembed";
import { opengraphAdapter } from "./adapters/opengraph";
import { pixivAdapter } from "./adapters/pixiv";
import { spotifyAdapter } from "./adapters/spotify";
import { tiktokAdapter, tiktokPreviewAdapter } from "./adapters/tiktok";

const CACHE_TTL_MS = 90_000;
const CACHE_LIMIT = 120;

const cache = new Map<string, { at: number; value: DownloadResult }>();

function readCache(key: string): DownloadResult | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return hit.value;
}

function writeCache(key: string, value: DownloadResult): void {
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), value });
}

function hintFor(platform: PlatformId | null, errors: DownloadError[]): string | undefined {
  const explicit = errors.find((error) => error.hint)?.hint;
  if (explicit) return explicit;

  if (platform) {
    const info = PLATFORM_MAP[platform];
    if (info.level === "preview") {
      return `${info.label} membatasi akses berkas dari server. Buka tautan aslinya untuk mengunduh manual.`;
    }
    if (info.level === "partial") {
      return `${info.label} hanya menyediakan cuplikan atau stream terpisah. Coba lagi beberapa saat lagi.`;
    }
    return `Layanan publik untuk ${info.label} sedang tidak merespons. Coba lagi beberapa saat lagi.`;
  }
  return "Pastikan tautan berisi ID media, bukan halaman utama atau hasil pencarian.";
}

export type ResolveInput = {
  url: string;
  platform?: PlatformId | null;
  /** Sertakan daftar adapter yang gagal di hasil, untuk diagnosis. */
  debug?: boolean;
};

type Step = { adapter: string; run: () => Promise<DownloadResult> };

/** Batas waktu per langkah dan total, supaya satu penyedia lambat tidak menggantung permintaan. */
const STEP_BUDGET_MS = 11_000;
const TOTAL_BUDGET_MS = 22_000;

async function withTimeout<T>(task: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new DownloadError(`${label} tidak merespons tepat waktu.`, "provider_down", 504)),
          ms,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Urutan: berkas langsung → adapter publik sesuai platform → Cobalt (bila
 * operator mengisinya) → oEmbed/iTunes → Open Graph. Kegagalan satu sumber
 * dikumpulkan supaya satu layanan yang mati tidak menggagalkan permintaan.
 */
export async function resolveDownload(input: ResolveInput): Promise<DownloadResult> {
  const normalized = normalizeUrl(input.url);
  if (!normalized) {
    throw new DownloadError(
      "Tautan tidak valid. Tempel URL lengkap dari aplikasi.",
      "invalid_url",
      400,
    );
  }

  const target = assertPublicUrl(normalized);
  const canonical = target.toString();
  const detected = detectPlatform(canonical);
  const platform: PlatformId | null = detected ?? input.platform ?? null;

  const cached = input.debug ? null : readCache(canonical);
  if (cached) return cached;

  const direct = directAdapter(canonical, platform);
  if (direct) {
    writeCache(canonical, direct);
    return direct;
  }

  const errors: DownloadError[] = [];
  const attempts: NonNullable<DownloadResult["attempts"]> = [];

  const finish = (value: DownloadResult): DownloadResult => {
    if (!input.debug) return value;
    return { ...value, attempts: [...attempts] };
  };

  const deadline = Date.now() + TOTAL_BUDGET_MS;

  const attempt = async ({ adapter, run }: Step): Promise<DownloadResult | null> => {
    const remaining = deadline - Date.now();
    if (remaining < 500) {
      const problem = new DownloadError(`${adapter} dilewati karena batas waktu habis.`, "provider_down", 504);
      errors.push(problem);
      attempts.push({ adapter, code: problem.code, message: problem.message });
      return null;
    }
    try {
      return await withTimeout(run(), Math.min(STEP_BUDGET_MS, remaining), adapter);
    } catch (error) {
      const problem =
        error instanceof DownloadError
          ? error
          : new DownloadError(
              error instanceof Error ? error.message : "Penyedia gagal menjawab.",
              "provider_down",
              502,
            );
      errors.push(problem);
      attempts.push({ adapter, code: problem.code, message: problem.message });
      return null;
    }
  };

  const steps: Step[] = [];

  if (platform === "tiktok") {
    steps.push({ adapter: "tikwm", run: () => tiktokAdapter(canonical) });
    steps.push({ adapter: "tikmate", run: () => tiktokPreviewAdapter(canonical) });
  } else if (platform === "twitter") {
    steps.push({ adapter: "fxtwitter", run: () => fxtwitterAdapter(canonical) });
  } else if (platform === "bilibili") {
    steps.push({ adapter: "bilibili", run: () => bilibiliAdapter(canonical) });
  } else if (platform === "bandcamp") {
    steps.push({ adapter: "bandcamp", run: () => bandcampAdapter(canonical) });
  } else if (platform === "spotify") {
    steps.push({ adapter: "spotify-embed", run: () => spotifyAdapter(canonical) });
  } else if (platform === "youtube") {
    steps.push({ adapter: "invidious", run: () => invidiousAdapter(canonical) });
  } else if (platform === "pixiv") {
    steps.push({ adapter: "pixiv", run: () => pixivAdapter(canonical) });
  }

  if (platform && COBALT_PLATFORMS.includes(platform) && cobaltConfig()) {
    steps.push({ adapter: "cobalt", run: () => cobaltAdapter(canonical, platform) });
  }

  if (platform && hasOembed(platform)) {
    steps.push({ adapter: "oembed", run: () => oembedAdapter(canonical, platform) });
  }

  steps.push({ adapter: "opengraph", run: () => opengraphAdapter(canonical, platform) });

  for (const step of steps) {
    const result = await attempt(step);
    if (result) {
      writeCache(canonical, result);
      return finish(result);
    }
  }

  const previewError = errors.find((error) => error.code === "not_found");
  const primary = previewError ?? errors[0];
  throw new DownloadError(
    primary?.message ?? "Tidak ada sumber yang bisa membaca tautan ini.",
    primary?.code ?? "unsupported",
    primary?.status ?? 422,
    hintFor(platform, errors),
  );
}

export type Capabilities = {
  cobalt: boolean;
  platforms: Array<{
    id: PlatformId;
    label: string;
    level: "full" | "partial" | "preview";
    note: string;
  }>;
};

export function capabilities(): Capabilities {
  return {
    cobalt: Boolean(cobaltConfig()),
    platforms: PLATFORMS.map((platform) => ({
      id: platform.id,
      label: platform.label,
      level: platform.level,
      note: platform.note,
    })),
  };
}
