const CONTEXT =
  /(otp|o\.t\.p|kode|code|verifikasi|verification|konfirmasi|confirm|pin|passcode|token|sandi|security)/i;

const CANDIDATE = /(?<![\d])(\d{4,8})(?![\d])/g;

function looksLikeNoise(value: string): boolean {
  const number = Number(value);
  // Tahun, nominal bulat besar, dan angka berurutan biasanya bukan OTP.
  if (value.length === 4 && number >= 1900 && number <= 2100) return true;
  if (/^(\d)\1+$/.test(value)) return true;
  return false;
}

/**
 * Cari kode OTP 4-8 digit. Angka yang berada dekat kata kunci (kode, OTP,
 * verifikasi) diprioritaskan; kalau tidak ada, kandidat pertama yang wajar.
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
    const score = CONTEXT.test(around) ? 2 : value.length >= 6 ? 1 : 0;
    found.push({ value, score, index });
  }

  if (found.length === 0) return null;
  found.sort((a, b) => b.score - a.score || a.index - b.index);
  return found[0].value;
}
