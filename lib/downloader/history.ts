import type { PlatformId } from "./platforms";

export type HistoryEntry = {
  id: string;
  url: string;
  platform: PlatformId | null;
  title: string;
  thumbnail?: string;
  author?: string;
  at: number;
};

const KEY = "ntp:downloader:history";
const MAX = 12;

export function readHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is HistoryEntry => {
        if (!item || typeof item !== "object") return false;
        const entry = item as Partial<HistoryEntry>;
        return typeof entry.id === "string" && typeof entry.url === "string" && typeof entry.title === "string";
      })
      .slice(0, MAX);
  } catch {
    return [];
  }
}

function persist(entries: HistoryEntry[]): HistoryEntry[] {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX)));
    } catch {
      // localStorage penuh atau diblokir: riwayat hanya hilang, bukan error.
    }
  }
  return entries.slice(0, MAX);
}

export function pushHistory(entries: HistoryEntry[], entry: Omit<HistoryEntry, "id" | "at">): HistoryEntry[] {
  const next: HistoryEntry = {
    ...entry,
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
  };
  return persist([next, ...entries.filter((item) => item.url !== entry.url)]);
}

export function removeHistory(entries: HistoryEntry[], id: string): HistoryEntry[] {
  return persist(entries.filter((item) => item.id !== id));
}

export function clearHistory(): HistoryEntry[] {
  return persist([]);
}
