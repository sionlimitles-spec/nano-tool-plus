import { defineCloudflareConfig } from "@opennextjs/cloudflare";

/**
 * Konfigurasi default: seluruh route dijalankan di Worker, aset statis dilayani
 * dari binding ASSETS. Tidak ada cache incremental karena semua halaman tool
 * bersifat dinamis per pengguna.
 */
export default defineCloudflareConfig({});
