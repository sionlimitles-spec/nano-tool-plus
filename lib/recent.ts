const KEY = "ntp:recent";
const MAX = 4;

/** Slug tool yang terakhir dibuka, terbaru di depan. */
export function readRecent(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string").slice(0, MAX);
  } catch {
    return [];
  }
}

export function recordTool(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    const next = [slug, ...readRecent().filter((item) => item !== slug)].slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // localStorage bisa penuh atau dimatikan; bukan alasan untuk gagal.
  }
}
