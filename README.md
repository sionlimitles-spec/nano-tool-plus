# Nano Tool+

Kumpulan alat kecil sekali pakai. Tool aktif: **Temp Mail** — email sementara, kotak masuk
auto-refresh, pencarian, dan tombol salin OTP — dan **Media Downloader** — satu kolom untuk 18
platform dengan deteksi otomatis, preview, pilihan format, serta riwayat lokal.

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- Cloudflare Workers lewat `@opennextjs/cloudflare`
- Neon Postgres + Drizzle ORM (tabel feedback & statistik tool)
- Clerk (opsional), Resend (feedback), UploadThing (fondasi upload)
- Tema gelap monokrom dengan ambient glow, gradient border, tanpa emoji, ikon `lucide-react`,
  bottom nav kaca jeli 3 tab yang bisa digeser

## Struktur

```
app/
  layout.tsx               shell global: ambient glow, provider, bottom nav, toast
  template.tsx             transisi halaman
  page.tsx                 Beranda (hero video, aksi cepat, riwayat)
  tools/page.tsx           katalog tool aktif, 6 downloader, 8 "segera hadir"
  tools/temp-mail/page.tsx halaman Temp Mail
  tools/downloader/page.tsx            All Downloader (18 platform)
  tools/downloader/[platform]/page.tsx 6 preset: tiktok, instagram, youtube, spotify, douyin, pinterest
  info/page.tsx            tentang, privasi, changelog, feedback
  api/tempmail/            proxy provider email (domains, providers, accounts, token, messages)
  api/downloader/route.ts  resolve tautan (POST) + kapabilitas platform (GET)
  api/downloader/file/     proxy unduhan khusus CDN media yang di-allowlist
  api/feedback/            simpan ke Neon + kirim lewat Resend
  api/uploadthing/         route handler UploadThing
components/
  bottom-nav.tsx           nav 3 tab, pill geser + drag, liquid glass
  hero.tsx                 video banner, poster, hormati reduced-motion
  downloader/              tampilan downloader, ikon platform
  tempmail/                tampilan inbox, drawer pesan, penyimpanan lokal
  tool-card.tsx, toast.tsx, feedback-form.tsx, account-panel.tsx
lib/
  downloader/platforms.ts  daftar 18 platform, normalisasi URL, deteksi otomatis
  downloader/resolve.ts    orkestrator adapter + cache singkat
  downloader/adapters/     tikwm, cobalt, oembed, opengraph, direct
  downloader/net.ts        fetch ber-timeout, guard SSRF, allowlist CDN
  downloader/limit.ts      rate limit per IP
  tempmail/provider.ts     adaptor Mail.tm / Mail.gw / Guerrilla Mail
  tempmail/client.ts       klien fetch untuk browser
  tempmail/store.ts        localStorage (maks 5 inbox)
  otp.ts, recent.ts, site.ts, schema.ts, db.ts, utils.ts
public/
  banner.mp4, banner-poster.jpg
drizzle/0000_init.sql
.github/workflows/deploy.yml
```

## Jalankan di Termux

```bash
cd ~/nano-tool-plus
cp .env.example .env    # lalu isi DATABASE_URL dan UPLOADTHING_TOKEN
npm install
npm run dev             # next dev --webpack (SWC WASM, bukan native)
```

`npm run dev` memakai `--webpack` karena paket `@next/swc-android-arm64` berhenti di versi 13,
sementara Next 16 memakai Turbopack native yang tidak punya build Android. Konsekuensinya dev
server lebih lambat dan build di HP memakan waktu beberapa menit.

Perintah lain:

```bash
npm run typecheck       # tsc --noEmit
npm run build           # next build --webpack (produksi, di HP)
npm run db:push         # dorong skema Drizzle ke Neon
npx opennextjs-cloudflare build   # TIDAK jalan di Android, lihat di bawah
```

### Kenapa build produksi tidak bisa di HP

`@opennextjs/cloudflare` bergantung pada `@ast-grep/napi` yang tidak menyediakan binari
`android-arm64`. Jadi bundling Worker harus dijalankan di CI (GitHub Actions) atau di
Cloudflare Workers Builds. `next build` sendiri tetap bisa di HP untuk memeriksa error.

## Variabel lingkungan

| Nama | Wajib | Catatan |
|---|---|---|
| `DATABASE_URL` | ya untuk feedback | endpoint `-pooler` Neon, driver HTTP `@neondatabase/serverless` |
| `UPLOADTHING_TOKEN` | untuk upload | token base64 dari dashboard UploadThing |
| `RESEND_API_KEY` | tidak | tanpa ini feedback tetap tersimpan di Neon |
| `RESEND_FROM` | tidak | harus domain terverifikasi di Resend |
| `FEEDBACK_TO_EMAIL` | tidak | tujuan notifikasi feedback |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | tidak | tanpa ini blok akun disembunyikan |
| `CLERK_SECRET_KEY` | tidak | dipakai bila Clerk diaktifkan |
| `COBALT_API_URL` | tidak | endpoint Cobalt (API v10) untuk unduhan penuh platform selain TikTok |
| `COBALT_API_KEY` | tidak | header `Authorization: Api-Key <key>` bila instance Cobalt memakainya |

Di produksi semua nilai di atas menjadi **secret Worker**, bukan file `.env`.

## Media Downloader: kemampuan per platform

`POST /api/downloader` menerima `{ url, platform? }`. Platform dideteksi dari host tautan (bukan
dari klaim klien). Urutan adapter: berkas langsung → TikWM (TikTok) → Cobalt (bila
`COBALT_API_URL` diisi) → oEmbed/iTunes → Open Graph. Kegagalan satu adapter dikumpulkan, tidak
menggagalkan seluruh permintaan.

| Kemampuan | Platform | Sumber |
|---|---|---|
| **Penuh** (video tanpa watermark, MP3, sampul) | TikTok | TikWM, tanpa kunci API |
| **Preview** saat kuota TikWM habis | TikTok | TikMate (judul, sampul, penulis) → oEmbed resmi |
| **Preview** (judul, sampul, tautan sumber) | YouTube, Spotify, SoundCloud, Pinterest, Apple Music (plus cuplikan audio 30 detik dari iTunes) | oEmbed / iTunes |
| **Preview** + siap naik penuh bila Cobalt aktif | Instagram, YouTube, Twitter/X, Bilibili, Pinterest, Facebook, Reddit, SoundCloud, TikTok | Cobalt |
| **Preview saja** (butuh API berbayar/khusus) | Douyin, RedNote, Threads, Bandcamp, Pixiv, TeraBox, Weibo | Open Graph |

Catatan kejujuran: TikTok memakai kuota gratis TikWM yang dihitung per IP. Worker Cloudflare
berbagi IP egress dengan banyak aplikasi, jadi kuota 10.000 permintaan/hari itu bisa habis dan
saat itu TikTok turun ke preview (TikMate/oEmbed) dengan pesan yang jelas. Instagram, Twitter/X,
Douyin, dan sejenisnya kerap mengembalikan HTTP 429 atau halaman login ke IP datacenter,
sehingga preview bisa gagal dan UI menampilkan pesan yang jelas beserta tombol buka tautan.
Open Graph dipakai sebagai jaring terakhir dan menolak halaman generik tanpa isi. Tidak ada
instance Cobalt publik yang stabil; karena itu Cobalt bersifat opsional lewat env, bukan bawaan.

Pengamanan:

- Rate limit 24 permintaan/menit per IP (bucket dalam memori isolate) plus cache hasil 90 detik.
- Guard SSRF: hanya http(s) publik, tolak host lokal/privat, IPv6 literal, dan port non-standar.
- `/api/downloader/file` hanya meneruskan host CDN yang di-allowlist (tiktokcdn, tikwm,
  cdninstagram, fbcdn, googlevideo, sndcdn, pinimg, bilivideo, hdslb, twimg, ytimg, mzstatic,
  scdn.co); host lain ditolak 403 dan UI membuka tautannya di tab baru.
- Proxy meneruskan `Range`, membatasi ukuran 240 MB, menolak `text/html`/`application/json`,
  dan tidak menyimpan berkas di server.

## Temp Mail: tiga sumber, dipilih otomatis

`GET /api/tempmail/providers` memeriksa ketersediaan tiap penyedia paralel dengan timeout
3,5 detik, lalu UI memilih yang hidup:

1. **Mail.tm** — API tanpa key, domain publik. Saat proyek ini dibangun, `api.mail.tm/domains`
   mengembalikan `hydra:totalItems: 0`, jadi otomatis dilewati.
2. **Mail.gw** — perangkat lunak sama, sering tidak merespons dari jaringan ini.
3. **Guerrilla Mail** — tanpa key, sesi `sid_token`, alamat berlaku ±1 jam. Ini yang dipakai
   selama dua yang lain kosong.

Semua panggilan melewati route handler Next (`/api/tempmail/*`), jadi browser tidak pernah
menembak API pihak ketiga langsung dan tidak ada masalah CORS. Base URL provider dikunci di
server, sehingga route tidak bisa disalahgunakan sebagai proxy bebas (SSRF).

Isi email dirender di `<iframe sandbox="">` tanpa `allow-scripts`, ditambah CSP di dalam
dokumen, jadi skrip atau form dari pengirim tidak bisa jalan.

## Endpoint

| Method | Path | Fungsi |
|---|---|---|
| GET | `/api/tempmail/providers` | status tiap penyedia + daftar domain |
| GET | `/api/tempmail/domains?provider=` | domain aktif satu penyedia |
| POST | `/api/tempmail/accounts` | buat inbox (`provider`, `domain?`, `localPart?`) |
| POST | `/api/tempmail/token` | perbarui sesi Mail.tm/Mail.gw |
| GET | `/api/tempmail/messages` | daftar pesan (header `Authorization: Bearer <token>`) |
| GET/DELETE | `/api/tempmail/messages/[id]` | baca atau hapus satu pesan |
| GET | `/api/downloader` | kapabilitas platform + status Cobalt |
| POST | `/api/downloader` | resolve `{ url, platform? }` jadi preview + opsi media |
| GET | `/api/downloader/file?u=&n=` | proxy unduhan CDN ter-allowlist |
| POST | `/api/feedback` | simpan ke Neon, kirim lewat Resend |
| GET/POST | `/api/uploadthing` | UploadThing router |

## Deploy

### Opsi A — Workers Builds (tanpa API token)

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Workers** → **Connect to Git**.
2. Pilih repo `nano-tool-plus`.
3. Build command: `npx opennextjs-cloudflare build`
   Deploy command: `npx wrangler deploy`
4. Tambahkan secret di **Settings → Variables and Secrets**: `DATABASE_URL`, `UPLOADTHING_TOKEN`,
   dan opsional `RESEND_API_KEY`, `RESEND_FROM`, `FEEDBACK_TO_EMAIL`,
   `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`.
5. URL: `https://nano-tool-plus.<subdomain>.workers.dev`.

### Opsi B — GitHub Actions

Workflow `.github/workflows/deploy.yml` sudah disiapkan. Tanpa token, workflow tetap
menjalankan typecheck + build OpenNext (jadi error kode tetap ketahuan) dan melewati deploy
dengan pesan yang jelas.

Tambahkan secret repo:

```bash
gh secret set CLOUDFLARE_API_TOKEN        # token dengan izin Workers Scripts:Edit
gh secret set CLOUDFLARE_ACCOUNT_ID       # e847f5f3748b78332d2631242533e4d5
gh secret set DATABASE_URL
gh secret set UPLOADTHING_TOKEN
```

Setiap push ke `main` akan typecheck, build, lalu deploy.

## Checklist dashboard

- **Neon** — database `nano_tool_plus` sudah berisi tabel `feedback` dan `tool_events`
  (lihat `drizzle/0000_init.sql`).
- **Cloudflare** — Worker `nano-tool-plus`, subdomain `sionlimitles.workers.dev` aktif,
  observability menyala di `wrangler.jsonc`.
- **Clerk** — opsional. Kalau diaktifkan, isi kedua kunci lalu daftarkan origin
  `https://nano-tool-plus.<subdomain>.workers.dev` di allowed origins.
- **Resend** — verifikasi domain pengirim, lalu isi `RESEND_API_KEY`, `RESEND_FROM`,
  `FEEDBACK_TO_EMAIL`.
- **UploadThing** — token sudah dipakai untuk `/api/uploadthing`; belum ada UI upload,
  menunggu tool gambar/PDF.

## Batasan yang diketahui

- Alamat Guerrilla Mail kedaluwarsa sekitar satu jam dan tidak bisa diperpanjang; UI akan
  meminta alamat baru. Dari jaringan ini Guerrilla selalu memberi domain
  `guerrillamailblock.com` (parameter `domain` dan `site_id` diabaikan), walau email sambutan
  menyebut `sharklasers.com` — keduanya menuju kotak masuk yang sama.
- Mail.tm membatasi permintaan per IP; route handler sudah melakukan satu kali retry dengan
  jeda saat menerima 429.
- Auto-refresh berhenti saat tab tidak aktif dan melanjutkan saat tab kembali terlihat.
- Batas 5 alamat di `localStorage`; password hanya tersimpan di perangkat.
- `wrangler dev` / `wrangler pages dev` tidak bisa jalan di Termux karena `workerd` tidak punya
  build Android. Pratinjau produksi hanya lewat deploy.
- Media Downloader: hanya TikTok yang bisa diunduh penuh tanpa konfigurasi tambahan. Platform
  lain menampilkan preview; unduhan berkasnya butuh instance Cobalt (`COBALT_API_URL`) yang
  hidup atau API resmi platform. Tautan CDN TikTok dari TikWM berlaku sementara dan bisa
  kedaluwarsa; riwayat di `localStorage` menyimpan maksimal 12 entri dan thumbnail-nya bisa
  ikut kedaluwarsa. Rate limit dan cache disimpan per isolate Worker, bukan global.
