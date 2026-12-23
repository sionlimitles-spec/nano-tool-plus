/**
 * Daftar platform yang dikenali Media Downloader. Modul ini murni (tanpa API
 * Node) supaya bisa dipakai di server untuk validasi maupun di browser untuk
 * deteksi langsung saat pengguna mengetik.
 */

export const PLATFORM_IDS = [
  "tiktok",
  "instagram",
  "youtube",
  "twitter",
  "spotify",
  "bilibili",
  "douyin",
  "rednote",
  "threads",
  "pinterest",
  "applemusic",
  "facebook",
  "bandcamp",
  "pixiv",
  "reddit",
  "terabox",
  "soundcloud",
  "weibo",
] as const;

export type PlatformId = (typeof PLATFORM_IDS)[number];

/**
 * `full`   — media bisa diunduh langsung tanpa kunci API.
 * `preview`— judul, sampul, dan tautan sumber tersedia; berkas media butuh
 *            Cobalt atau API resmi platform.
 */
export type PlatformLevel = "full" | "preview";

export type Platform = {
  id: PlatformId;
  label: string;
  /** Nama ikon lucide-react. */
  icon: string;
  hosts: string[];
  level: PlatformLevel;
  /** Bisa naik ke unduhan penuh bila COBALT_API_URL diisi. */
  cobalt: boolean;
  note: string;
  examples: string[];
  /** Halaman preset di /tools/downloader/<id>. */
  preset: boolean;
};

export const PLATFORMS: Platform[] = [
  {
    id: "tiktok",
    label: "TikTok",
    icon: "music-2",
    hosts: ["tiktok.com", "vt.tiktok.com", "vm.tiktok.com"],
    level: "full",
    cobalt: true,
    note: "Video tanpa watermark, audio MP3, dan sampul. Bila kuota gratis TikWM habis, tampil preview resmi TikTok.",
    examples: ["https://www.tiktok.com/@tiktok/video/7106594312292453675", "https://vt.tiktok.com/ZM6abc123/"],
    preset: true,
  },
  {
    id: "instagram",
    label: "Instagram",
    icon: "camera",
    hosts: ["instagram.com", "instagr.am"],
    level: "preview",
    cobalt: true,
    note: "Preview tanpa login. Reel, foto, dan carousel butuh Cobalt.",
    examples: ["https://www.instagram.com/reel/…", "https://www.instagram.com/p/…"],
    preset: true,
  },
  {
    id: "youtube",
    label: "YouTube",
    icon: "circle-play",
    hosts: ["youtube.com", "youtu.be", "music.youtube.com", "m.youtube.com"],
    level: "preview",
    cobalt: true,
    note: "Judul dan sampul gratis. Unduh video atau audio butuh Cobalt.",
    examples: ["https://youtu.be/dQw4w9WgXcQ", "https://www.youtube.com/shorts/…"],
    preset: true,
  },
  {
    id: "twitter",
    label: "Twitter / X",
    icon: "feather",
    hosts: ["twitter.com", "x.com", "t.co", "mobile.twitter.com"],
    level: "preview",
    cobalt: true,
    note: "Video X butuh Cobalt; tanpa itu hanya preview.",
    examples: ["https://x.com/…/status/…"],
    preset: false,
  },
  {
    id: "spotify",
    label: "Spotify",
    icon: "disc-3",
    hosts: ["open.spotify.com", "spotify.link", "spotify.com"],
    level: "preview",
    cobalt: false,
    note: "Spotify tidak menyediakan unduhan audio; yang tampil hanya preview resmi.",
    examples: ["https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT"],
    preset: true,
  },
  {
    id: "bilibili",
    label: "Bilibili",
    icon: "tv",
    hosts: ["bilibili.com", "b23.tv", "m.bilibili.com"],
    level: "preview",
    cobalt: true,
    note: "Butuh Cobalt; API publik Bilibili menolak permintaan tanpa tanda tangan.",
    examples: ["https://www.bilibili.com/video/BV…"],
    preset: false,
  },
  {
    id: "douyin",
    label: "Douyin",
    icon: "music",
    hosts: ["douyin.com", "v.douyin.com", "iesdouyin.com"],
    level: "preview",
    cobalt: false,
    note: "Douyin butuh API khusus; saat ini hanya preview dan tautan sumber.",
    examples: ["https://v.douyin.com/…"],
    preset: true,
  },
  {
    id: "rednote",
    label: "RedNote",
    icon: "book-heart",
    hosts: ["xiaohongshu.com", "xhslink.com", "xhs.cn"],
    level: "preview",
    cobalt: false,
    note: "Xiaohongshu membatasi akses tanpa aplikasi; hanya preview.",
    examples: ["https://www.xiaohongshu.com/explore/…", "https://xhslink.com/…"],
    preset: false,
  },
  {
    id: "threads",
    label: "Threads",
    icon: "at-sign",
    hosts: ["threads.net", "threads.com"],
    level: "preview",
    cobalt: false,
    note: "Preview dan tautan sumber; media butuh API sendiri.",
    examples: ["https://www.threads.net/@…/post/…"],
    preset: false,
  },
  {
    id: "pinterest",
    label: "Pinterest",
    icon: "pin",
    hosts: ["pinterest.com", "pin.it", "id.pinterest.com"],
    level: "preview",
    cobalt: true,
    note: "Sampul pin tampil; video pin butuh Cobalt.",
    examples: ["https://pin.it/…", "https://www.pinterest.com/pin/…"],
    preset: true,
  },
  {
    id: "applemusic",
    label: "Apple Music",
    icon: "music",
    hosts: ["music.apple.com", "itunes.apple.com"],
    level: "preview",
    cobalt: false,
    note: "Metadata dari iTunes; tersedia cuplikan audio resmi 30 detik.",
    examples: ["https://music.apple.com/us/album/…/1440833098?i=1440833100"],
    preset: false,
  },
  {
    id: "facebook",
    label: "Facebook",
    icon: "thumbs-up",
    hosts: ["facebook.com", "fb.watch", "m.facebook.com", "web.facebook.com"],
    level: "preview",
    cobalt: true,
    note: "Video Facebook butuh Cobalt atau login.",
    examples: ["https://www.facebook.com/watch/?v=…", "https://fb.watch/…"],
    preset: false,
  },
  {
    id: "bandcamp",
    label: "Bandcamp",
    icon: "radio",
    hosts: ["bandcamp.com"],
    level: "preview",
    cobalt: false,
    note: "Preview halaman; unduhan resmi hanya dari pembelian di Bandcamp.",
    examples: ["https://artist.bandcamp.com/track/…"],
    preset: false,
  },
  {
    id: "pixiv",
    label: "Pixiv",
    icon: "palette",
    hosts: ["pixiv.net"],
    level: "preview",
    cobalt: false,
    note: "Pixiv memerlukan login untuk banyak karya; hanya preview.",
    examples: ["https://www.pixiv.net/artworks/…"],
    preset: false,
  },
  {
    id: "reddit",
    label: "Reddit",
    icon: "message-circle",
    hosts: ["reddit.com", "redd.it", "old.reddit.com"],
    level: "preview",
    cobalt: true,
    note: "Reddit memblokir akses tanpa kunci; video butuh Cobalt.",
    examples: ["https://www.reddit.com/r/…/comments/…"],
    preset: false,
  },
  {
    id: "terabox",
    label: "TeraBox",
    icon: "hard-drive-download",
    hosts: ["terabox.com", "1024terabox.com", "teraboxapp.com", "freeterabox.com"],
    level: "preview",
    cobalt: false,
    note: "TeraBox butuh API berbayar untuk tautan unduhan langsung.",
    examples: ["https://www.terabox.com/s/…"],
    preset: false,
  },
  {
    id: "soundcloud",
    label: "SoundCloud",
    icon: "cloud",
    hosts: ["soundcloud.com", "snd.sc", "on.soundcloud.com"],
    level: "preview",
    cobalt: true,
    note: "Metadata gratis; unduh audio butuh Cobalt.",
    examples: ["https://soundcloud.com/…"],
    preset: false,
  },
  {
    id: "weibo",
    label: "Weibo",
    icon: "rss",
    hosts: ["weibo.com", "weibo.cn", "m.weibo.cn", "video.weibo.com"],
    level: "preview",
    cobalt: false,
    note: "Weibo memerlukan cookie khusus; hanya preview.",
    examples: ["https://m.weibo.cn/detail/…"],
    preset: false,
  },
];

export const PLATFORM_MAP: Record<PlatformId, Platform> = PLATFORMS.reduce(
  (accumulator, platform) => {
    accumulator[platform.id] = platform;
    return accumulator;
  },
  {} as Record<PlatformId, Platform>,
);

export const PRESET_PLATFORMS = PLATFORMS.filter((platform) => platform.preset);

export function isPlatformId(value: string | null | undefined): value is PlatformId {
  return typeof value === "string" && (PLATFORM_IDS as readonly string[]).includes(value);
}

export function platformLabel(id: PlatformId): string {
  return PLATFORM_MAP[id]?.label ?? "Tidak dikenal";
}

/** Tambahkan skema bila hilang, buang spasi, dan tolak yang bukan http(s). */
export function normalizeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\s+/g, "");
  if (!trimmed) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function detectPlatform(raw: string | null | undefined): PlatformId | null {
  const normalized = normalizeUrl(raw);
  if (!normalized) return null;

  let host: string;
  try {
    host = new URL(normalized).hostname.toLowerCase();
  } catch {
    return null;
  }

  for (const platform of PLATFORMS) {
    for (const candidate of platform.hosts) {
      if (host === candidate || host.endsWith(`.${candidate}`)) return platform.id;
    }
  }
  return null;
}

export function platformHref(id: PlatformId): string {
  return `/tools/downloader/${id}`;
}
