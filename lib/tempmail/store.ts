import type { Inbox } from "@/lib/tempmail/client";

const KEY = "ntp:tempmail:inboxes";
const ACTIVE_KEY = "ntp:tempmail:active";

export const MAX_INBOXES = 5;

export function loadInboxes(): Inbox[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isInbox).slice(0, MAX_INBOXES);
  } catch {
    return [];
  }
}

export function saveInboxes(inboxes: Inbox[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(inboxes.slice(0, MAX_INBOXES)));
  } catch {
    // Kuota penuh: abaikan, daftar tetap hidup di memori sampai refresh.
  }
}

export function loadActiveId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

export function saveActiveId(id: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (id) window.localStorage.setItem(ACTIVE_KEY, id);
    else window.localStorage.removeItem(ACTIVE_KEY);
  } catch {
    // idem
  }
}

/** Terbaru di depan; alamat terlama dibuang saat melewati batas. */
export function addInbox(list: Inbox[], inbox: Inbox): Inbox[] {
  return [inbox, ...list.filter((item) => item.address !== inbox.address)].slice(0, MAX_INBOXES);
}

function isInbox(value: unknown): value is Inbox {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.address === "string" &&
    typeof item.password === "string" &&
    typeof item.token === "string" &&
    (item.provider === "mailtm" || item.provider === "mailgw" || item.provider === "guerrilla")
  );
}
