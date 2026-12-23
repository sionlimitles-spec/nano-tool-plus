import { assertPublicUrl } from "./net";
import { DownloadError, type DownloadResult } from "./types";
import { PLATFORM_MAP, PLATFORMS, detectPlatform, normalizeUrl, type PlatformId } from "./platforms";
import { cobaltAdapter, cobaltConfig } from "./adapters/cobalt";
import { directAdapter } from "./adapters/direct";
import { hasOembed, oembedAdapter } from "./adapters/oembed";
import { opengraphAdapter } from "./adapters/opengraph";
import { tiktokAdapter } from "./adapters/tiktok";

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

  if (platform && PLATFORM_MAP[platform]?.cobalt && !cobaltConfig()) {
    return "Platform ini bisa diunduh penuh setelah COBALT_API_URL diisi di server.";
  }
  if (platform) {
    return `Buka tautan aslinya di ${PLATFORM_MAP[platform].label} bila preview tidak muncul.`;
  }
  return "Pastikan tautan berisi ID media, bukan halaman utama atau hasil pencarian.";
}

export type ResolveInput = {
  url: string;
  platform?: PlatformId | null;
};

/**
 * Urutan percobaan: berkas langsung → adapter penuh (TikTok/Cobalt) → oEmbed →
 * Open Graph. Setiap kegagalan dikumpulkan, bukan dilempar, supaya satu API
 * yang mati tidak menggagalkan seluruh permintaan.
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

  const cached = readCache(canonical);
  if (cached) return cached;

  const direct = directAdapter(canonical, platform);
  if (direct) {
    writeCache(canonical, direct);
    return direct;
  }

  const errors: DownloadError[] = [];

  const attempt = async (run: () => Promise<DownloadResult>): Promise<DownloadResult | null> => {
    try {
      return await run();
    } catch (error) {
      if (error instanceof DownloadError) {
        errors.push(error);
        console.warn(`[downloader] adapter gagal: ${error.code} ${error.message}`);
      } else {
        console.warn(`[downloader] adapter error: ${error instanceof Error ? error.message : String(error)}`);
        errors.push(
          new DownloadError(
            error instanceof Error ? error.message : "Penyedia gagal menjawab.",
            "provider_down",
            502,
          ),
        );
      }
      return null;
    }
  };

  if (platform === "tiktok") {
    const result = await attempt(() => tiktokAdapter(canonical));
    if (result) {
      writeCache(canonical, result);
      return result;
    }
  }

  if (platform && PLATFORM_MAP[platform]?.cobalt && cobaltConfig()) {
    const result = await attempt(() => cobaltAdapter(canonical, platform));
    if (result) {
      writeCache(canonical, result);
      return result;
    }
  }

  if (platform && hasOembed(platform)) {
    const result = await attempt(() => oembedAdapter(canonical, platform));
    if (result) {
      writeCache(canonical, result);
      return result;
    }
  }

  const graph = await attempt(() => opengraphAdapter(canonical, platform));
  if (graph) {
    writeCache(canonical, graph);
    return graph;
  }

  const primary = errors[0];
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
    level: "full" | "preview";
    cobalt: boolean;
    note: string;
  }>;
};

export function capabilities(): Capabilities {
  const cobalt = Boolean(cobaltConfig());
  return {
    cobalt,
    platforms: PLATFORMS.map((platform) => ({
      id: platform.id,
      label: platform.label,
      level: platform.level,
      cobalt: platform.cobalt && cobalt,
      note: platform.note,
    })),
  };
}
