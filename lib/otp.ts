const CONTEXT =
  /(otp|o\.t\.p|kode|code|verifikasi|verification|konfirmasi|confirm|pin|passcode|token|sandi|security|masuk|login|authenticator)/i;

const CANDIDATE = /(?<![\d])(\d{4,8})(?![\d])/g;

/** Penanda nominal/nomor panjang yang sering muncul di email transaksi. */
const AMOUNT = /(rp\.?|idr|usd|eur|\$|total|harga|bayar|tagihan|amount|price|saldo|balance|invoice)/i;

function looksLikeNoise(value: string): boolean {
  const number = Number(value);
  // Tahun dan angka berulang hampir tidak pernah jadi kode verifikasi.
  if (value.length === 4 && number >= 1900 && number <= 2100) return true;
  if (/^(\d)\1+$/.test(value)) return true;
  return false;
}

/**
 * Cari kode OTP 4-8 digit. Angka yang berdekatan dengan kata kunci (kode, OTP,
 * verifikasi, login) menang; tanpa kata kunci hanya 4-6 digit yang diterima,
 * supaya nominal rupiah dan nomor referensi tidak ikut tersalin.
 */
export function extractOtp(text: string | null | undefined): string | null {
  if (!text) return null;
  const flat = text.replace(/\s+/g, " ").slice(0, 8000);
  const found: Array<{ value: string; score: number; index: number }> = [];

  for (const match of flat.matchAll(CANDIDATE)) {
    const value = match[1];
    if (looksLikeNoise(value)) continue;

    const index = match.index ?? 0;
    const around = flat.slice(Math.max(0, index - 48), Math.min(flat.length, index + value.length + 48));
    const before = flat.slice(Math.max(0, index - 24), index);
    const nearContext = CONTEXT.test(around);

    // "Total Rp 150.000" atau "amount 250000" bukan kode.
    if (!nearContext && AMOUNT.test(before)) continue;

    const score = nearContext ? 2 : value.length <= 6 ? 1 : 0;
    found.push({ value, score, index });
  }

  const best = found.filter((item) => item.score > 0).sort((a, b) => b.score - a.score || a.index - b.index)[0];
  return best?.value ?? null;
}
