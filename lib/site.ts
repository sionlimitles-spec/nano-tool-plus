export type ToolStatus = "active" | "soon";

export type Tool = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  href?: string;
  status: ToolStatus;
  badge?: string;
};

const TEMP_MAIL: Tool = {
  slug: "temp-mail",
  name: "Temp Mail",
  tagline: "Email sekali pakai, langsung masuk",
  description:
    "Buat alamat sementara, pantau kotak masuk otomatis, baca pesan dengan aman, dan salin kode OTP dalam satu ketukan.",
  href: "/tools/temp-mail",
  status: "active",
};

const DOWNLOADER: Tool = {
  slug: "downloader",
  name: "Media Downloader",
  tagline: "Satu kolom untuk 18 platform",
  description:
    "Tempel tautan TikTok, Instagram, YouTube, atau platform lain. Platform dikenali otomatis, preview dan pilihan format muncul bila tersedia.",
  href: "/tools/downloader",
  status: "active",
  badge: "18 platform",
};

export const ACTIVE_TOOLS: Tool[] = [DOWNLOADER, TEMP_MAIL];

/** Tetap diekspor untuk kompatibilitas halaman lama. */
export const ACTIVE_TOOL: Tool = TEMP_MAIL;

export const DOWNLOADER_TOOLS: Tool[] = [
  {
    slug: "tiktok",
    name: "TikTok Downloader",
    tagline: "Video tanpa watermark",
    description: "Unduh video TikTok tanpa watermark, audio MP3, dan sampul dalam satu layar.",
    href: "/tools/downloader/tiktok",
    status: "active",
  },
  {
    slug: "instagram",
    name: "Instagram Downloader",
    tagline: "Reel, foto, carousel",
    description: "Preview reel dan foto Instagram; unduhan penuh aktif bila Cobalt tersambung.",
    href: "/tools/downloader/instagram",
    status: "active",
  },
  {
    slug: "youtube",
    name: "YouTube Downloader",
    tagline: "Judul, sampul, dan tautan",
    description: "Lihat judul dan sampul video YouTube, lalu unduh lewat Cobalt bila tersedia.",
    href: "/tools/downloader/youtube",
    status: "active",
  },
  {
    slug: "spotify",
    name: "Spotify Downloader",
    tagline: "Preview lagu dan sampul",
    description: "Ambil judul, artis, dan sampul lagu Spotify. Audio penuh tidak disediakan Spotify.",
    href: "/tools/downloader/spotify",
    status: "active",
  },
  {
    slug: "douyin",
    name: "Douyin Downloader",
    tagline: "Preview tautan Douyin",
    description: "Baca metadata tautan Douyin; berkas video butuh API khusus.",
    href: "/tools/downloader/douyin",
    status: "active",
  },
  {
    slug: "pinterest",
    name: "Pinterest Downloader",
    tagline: "Pin dan video pin",
    description: "Tampilkan pin dan sampul resolusi penuh; video pin butuh Cobalt.",
    href: "/tools/downloader/pinterest",
    status: "active",
  },
];

export const UPCOMING_TOOLS: Tool[] = [
  {
    slug: "json-formatter",
    name: "JSON Formatter",
    tagline: "Rapikan dan validasi JSON",
    description: "Format, minify, dan telusuri struktur JSON dengan penanda kesalahan.",
    status: "soon",
  },
  {
    slug: "base64",
    name: "Base64",
    tagline: "Encode dan decode teks",
    description: "Konversi teks dan berkas kecil ke Base64 dan sebaliknya.",
    status: "soon",
  },
  {
    slug: "qr-generator",
    name: "QR Generator",
    tagline: "Tautan jadi kode pindai",
    description: "Buat QR untuk URL, teks, atau data kontak, lalu unduh sebagai PNG.",
    status: "soon",
  },
  {
    slug: "password-generator",
    name: "Password Generator",
    tagline: "Kata sandi acak yang kuat",
    description: "Atur panjang dan karakter, lihat kekuatan, lalu salin sekali klik.",
    status: "soon",
  },
  {
    slug: "hash-generator",
    name: "Hash Generator",
    tagline: "SHA dan MD5 dari teks",
    description: "Hitung digest untuk memverifikasi berkas atau teks.",
    status: "soon",
  },
  {
    slug: "image-compress",
    name: "Image Compress",
    tagline: "Kecilkan gambar di perangkat",
    description: "Kompres dan ubah ukuran gambar tanpa mengunggah ke server.",
    status: "soon",
  },
  {
    slug: "pdf-merge",
    name: "PDF Merge",
    tagline: "Gabung beberapa PDF",
    description: "Susun ulang urutan halaman dan gabungkan jadi satu berkas.",
    status: "soon",
  },
  {
    slug: "url-shortener",
    name: "URL Shortener",
    tagline: "Tautan panjang jadi ringkas",
    description: "Buat tautan pendek dengan riwayat dan penghitung klik.",
    status: "soon",
  },
];

export const ALL_TOOLS: Tool[] = [...ACTIVE_TOOLS, ...DOWNLOADER_TOOLS, ...UPCOMING_TOOLS];

export const SITE = {
  name: "Nano Tool+",
  shortName: "Nano",
  tagline: "Alat kecil, hasil cepat",
  version: "0.2.0",
  changelog: [
    {
      version: "0.2.0",
      date: "22 Desember 2026",
      notes: [
        "Media Downloader: deteksi otomatis 18 platform, preview, pilihan format, dan riwayat lokal.",
        "Enam halaman downloader khusus: TikTok, Instagram, YouTube, Spotify, Douyin, Pinterest.",
        "Wajah baru: gradient border, ambient glow, skeleton shimmer, dan bottom nav kaca yang bisa digeser.",
      ],
    },
    {
      version: "0.1.0",
      date: "22 Desember 2026",
      notes: [
        "Rilis awal: Temp Mail dengan multi-inbox, auto-refresh, dan deteksi OTP.",
        "Beranda, daftar tool, dan halaman Info.",
      ],
    },
  ],
};
