/**
 * Daftar platform yang dikenali All Downloader. Modul ini murni (tanpa API
 * Node) supaya bisa dipakai di server untuk validasi maupun di browser untuk
 * deteksi langsung saat pengguna mengetik atau menempel tautan.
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
 * `full`    — berkas media utama bisa diunduh tanpa kunci API.
 * `partial` — hanya sebagian: cuplikan resmi, atau audio dan video terpisah.
 * `preview` — judul, sampul, dan tautan sumber; berkas dibatasi platform.
 */
export type PlatformLevel = "full" | "partial" | "preview";

export type Platform = {
  id: PlatformId;
  label: string;
  /** Nama ikon lucide-react. */
  icon: string;
  hosts: string[];
  level: PlatformLevel;
  note: string;
  examples: string[];
};

export const PLATFORMS: Platform[] = [
  {
    id: "tiktok",
    label: "TikTok",
    icon: "music-2",
    hosts: ["tiktok.com", "vt.tiktok.com", "vm.tiktok.com"],
    level: "full",
    note: "Video tanpa watermark, audio MP3, dan sampul lewat layanan publik TikWM. Bila kuota gratisnya penuh, tampil preview resmi TikTok.",
    examples: ["https://www.tiktok.com/@tiktok/video/7106594312292453675"],
  },
  {
    id: "instagram",
    label: "Instagram",
    icon: "camera",
    hosts: ["instagram.com", "instagr.am"],
    level: "preview",
    note: "Instagram membatasi akses server tanpa login. Yang tampil hanya preview dan tautan sumber.",
    examples: ["https://www.instagram.com/reel/…"],
  },
  {
    id: "youtube",
    label: "YouTube",
    icon: "circle-play",
    hosts: ["youtube.com", "youtu.be", "music.youtube.com", "m.youtube.com"],
    level: "partial",
    note: "Lewat instance Invidious publik: audio atau video tanpa suara (berkas terpisah). Judul dan sampul selalu tersedia lewat oEmbed.",
    examples: ["https://youtu.be/dQw4w9WgXcQ"],
  },
  {
    id: "twitter",
    label: "Twitter / X",
    icon: "feather",
    hosts: ["twitter.com", "x.com", "t.co", "mobile.twitter.com"],
    level: "full",
    note: "Video dan foto diambil dari API publik FxTwitter tanpa kunci API.",
    examples: ["https://x.com/SpaceX/status/1841206275088290279"],
  },
  {
    id: "spotify",
    label: "Spotify",
    icon: "disc-3",
    hosts: ["open.spotify.com", "spotify.link", "spotify.com"],
    level: "partial",
    note: "Cuplikan audio resmi 30 detik plus judul, artis, dan sampul. Lagu penuh tidak disediakan Spotify untuk pihak ketiga.",
    examples: ["https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT"],
  },
  {
    id: "bilibili",
    label: "Bilibili",
    icon: "tv",
    hosts: ["bilibili.com", "b23.tv", "m.bilibili.com"],
    level: "full",
    note: "Halaman publik dan endpoint playurl HTML5 memberi video MP4 dengan suara hingga 720P.",
    examples: ["https://www.bilibili.com/video/BV1LmSNzJEdQ"],
  },
  {
    id: "douyin",
    label: "Douyin",
    icon: "music",
    hosts: ["douyin.com", "v.douyin.com", "iesdouyin.com"],
    level: "preview",
    note: "Douyin butuh API khusus; saat ini hanya preview dan tautan sumber.",
    examples: ["https://v.douyin.com/…"],
  },
  {
    id: "rednote",
    label: "RedNote",
    icon: "book-heart",
    hosts: ["xiaohongshu.com", "xhslink.com", "xhs.cn"],
    level: "preview",
    note: "Xiaohongshu membatasi akses tanpa aplikasi; hanya preview.",
    examples: ["https://www.xiaohongshu.com/explore/…"],
  },
  {
    id: "threads",
    label: "Threads",
    icon: "at-sign",
    hosts: ["threads.net", "threads.com"],
    level: "preview",
    note: "Preview dan tautan sumber; media butuh API sendiri.",
    examples: ["https://www.threads.net/@…/post/…"],
  },
  {
    id: "pinterest",
    label: "Pinterest",
    icon: "pin",
    hosts: ["pinterest.com", "pin.it", "id.pinterest.com"],
    level: "preview",
    note: "Judul, sampul, dan tautan pin lewat oEmbed publik. Video pin tidak tersedia tanpa login.",
    examples: ["https://pin.it/…"],
  },
  {
    id: "applemusic",
    label: "Apple Music",
    icon: "music",
    hosts: ["music.apple.com", "itunes.apple.com"],
    level: "partial",
    note: "Metadata dari iTunes plus cuplikan audio resmi 30 detik.",
    examples: ["https://music.apple.com/us/album/…/1440833098?i=1440833100"],
  },
  {
    id: "facebook",
    label: "Facebook",
    icon: "thumbs-up",
    hosts: ["facebook.com", "fb.watch", "m.facebook.com", "web.facebook.com"],
    level: "preview",
    note: "Facebook memblokir akses media tanpa login; hanya preview bila tersedia.",
    examples: ["https://www.facebook.com/watch/?v=…"],
  },
  {
    id: "bandcamp",
    label: "Bandcamp",
    icon: "radio",
    hosts: ["bandcamp.com"],
    level: "full",
    note: "Lagu yang bisa diputar publik diunduh sebagai MP3 128 kbps langsung dari halaman Bandcamp.",
    examples: ["https://sleepingatlast.bandcamp.com/track/saturn"],
  },
  {
    id: "pixiv",
    label: "Pixiv",
    icon: "palette",
    hosts: ["pixiv.net"],
    level: "partial",
    note: "Ilustrasi tunggal yang terbuka untuk tamu bisa diunduh. Karya multi-halaman atau terbatas hanya preview.",
    examples: ["https://www.pixiv.net/artworks/…"],
  },
  {
    id: "reddit",
    label: "Reddit",
    icon: "message-circle",
    hosts: ["reddit.com", "redd.it", "old.reddit.com"],
    level: "preview",
    note: "Reddit memblokir JSON publik dari server; judul dan penulis tampil lewat oEmbed.",
    examples: ["https://www.reddit.com/r/leagueoflegends/comments/1c9k9x/"],
  },
  {
    id: "terabox",
    label: "TeraBox",
    icon: "hard-drive-download",
    hosts: ["terabox.com", "1024terabox.com", "teraboxapp.com", "freeterabox.com"],
    level: "preview",
    note: "TeraBox butuh API berbayar untuk tautan unduhan langsung.",
    examples: ["https://www.terabox.com/s/…"],
  },
  {
    id: "soundcloud",
    label: "SoundCloud",
    icon: "cloud",
    hosts: ["soundcloud.com", "snd.sc", "on.soundcloud.com"],
    level: "preview",
    note: "Judul, sampul, dan penulis lewat oEmbed. Stream SoundCloud memakai HLS bertanda tangan sehingga berkas penuh tidak tersedia.",
    examples: ["https://soundcloud.com/forss/flickermood"],
  },
  {
    id: "weibo",
    label: "Weibo",
    icon: "rss",
    hosts: ["weibo.com", "weibo.cn", "m.weibo.cn", "video.weibo.com"],
    level: "preview",
    note: "Weibo memasang verifikasi pengunjung; hanya preview bila halaman terbuka.",
    examples: ["https://m.weibo.cn/detail/…"],
  },
];

export const PLATFORM_MAP: Record<PlatformId, Platform> = PLATFORMS.reduce(
  (accumulator, platform) => {
    accumulator[platform.id] = platform;
    return accumulator;
  },
  {} as Record<PlatformId, Platform>,
);

export const LEVEL_LABEL: Record<PlatformLevel, string> = {
  full: "Siap unduh",
  partial: "Sebagian",
  preview: "Preview",
};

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
  return `/tools/downloader?platform=${id}`;
}
