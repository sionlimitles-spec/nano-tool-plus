export type ToolStatus = "active" | "soon";

export type Tool = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  href?: string;
  status: ToolStatus;
};

export const ACTIVE_TOOL: Tool = {
  slug: "temp-mail",
  name: "Temp Mail",
  tagline: "Email sekali pakai, langsung masuk",
  description:
    "Buat alamat sementara, pantau kotak masuk otomatis, baca pesan dengan aman, dan salin kode OTP dalam satu ketukan.",
  href: "/tools/temp-mail",
  status: "active",
};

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

export const SITE = {
  name: "Nano Tool+",
  shortName: "Nano",
  tagline: "Alat kecil, hasil cepat",
  version: "0.1.0",
  changelog: [
    {
      version: "0.1.0",
      date: "22 Desember 2026",
      notes: ["Rilis awal: Temp Mail dengan multi-inbox, auto-refresh, dan deteksi OTP.", "Beranda, daftar tool, dan halaman Info."],
    },
  ],
};
