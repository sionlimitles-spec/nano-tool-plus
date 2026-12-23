"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  Copy,
  Inbox as InboxIcon,
  KeyRound,
  Loader2,
  Mail,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";
import {
  ApiError,
  createInbox,
  fetchMessage,
  fetchMessages,
  fetchProviders,
  providerLabel,
  removeMessage,
  renewSession,
  type Inbox,
  type MessageDetail,
  type MessageSummary,
  type ProviderId,
  type ProviderInfo,
} from "@/lib/tempmail/client";
import { addInbox, loadActiveId, loadInboxes, saveActiveId, saveInboxes } from "@/lib/tempmail/store";
import { recordTool } from "@/lib/recent";
import { extractOtp } from "@/lib/otp";
import { copyText, formatRelative, formatTime } from "@/lib/utils";
import { toast } from "@/components/toast";
import { MessageDrawer } from "@/components/tempmail/message-drawer";
import { PageControls } from "@/components/page-controls";
import { play } from "@/lib/sound";

const AUTO_MS = 25_000;
const REFRESH_STEPS = [10, 25, 60] as const;

type Filter = "all" | "unread" | "otp";

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function TempMailView() {
  const [inboxes, setInboxes] = useState<Inbox[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [provider, setProvider] = useState<ProviderId>("mailtm");
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [domain, setDomain] = useState("");

  const [messages, setMessages] = useState<MessageSummary[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [auto, setAuto] = useState(true);
  const [interval, setInterval] = useState<number>(AUTO_MS);
  const [lastFetchAt, setLastFetchAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());

  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<MessageDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const inboxesRef = useRef<Inbox[]>([]);
  const activeRef = useRef<Inbox | null>(null);
  const providersRef = useRef<ProviderInfo[]>([]);
  const openIdRef = useRef<string | null>(null);
  const inFlight = useRef(false);
  const booted = useRef(false);

  useEffect(() => {
    inboxesRef.current = inboxes;
  }, [inboxes]);

  useEffect(() => {
    activeRef.current = inboxes.find((item) => item.id === activeId) ?? null;
  }, [inboxes, activeId]);

  useEffect(() => {
    openIdRef.current = openId;
  }, [openId]);

  const commit = useCallback((list: Inbox[], nextActiveId: string | null) => {
    setInboxes(list);
    saveInboxes(list);
    setActiveId(nextActiveId);
    saveActiveId(nextActiveId);
  }, []);

  const applyUpdate = useCallback(
    (updated: Inbox) => {
      setInboxes((current) => {
        const next = current.map((item) => (item.id === updated.id ? updated : item));
        saveInboxes(next);
        return next;
      });
    },
    [],
  );

  /** Jalankan panggilan ber-token; kalau 401, login ulang sekali lalu ulangi. */
  const withAuth = useCallback(
    async <T,>(run: (inbox: Inbox) => Promise<T>): Promise<T> => {
      const inbox = activeRef.current;
      if (!inbox) throw new ApiError("Belum ada alamat email.", 400);
      try {
        return await run(inbox);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          const token = await renewSession(inbox);
          const updated = { ...inbox, token };
          applyUpdate(updated);
          return run(updated);
        }
        throw err;
      }
    },
    [applyUpdate],
  );

  const refresh = useCallback(
    async (silent = false) => {
      if (!activeRef.current || inFlight.current) return;
      inFlight.current = true;
      setRefreshing(true);
      if (!silent) setError(null);
      try {
        const list = await withAuth((inbox) => fetchMessages(inbox));
        setMessages(list);
        setError(null);
      } catch (err) {
        setError(errorMessage(err, "Gagal mengambil kotak masuk."));
      } finally {
        inFlight.current = false;
        setRefreshing(false);
        setLastFetchAt(Date.now());
      }
    },
    [withAuth],
  );

  const loadProviders = useCallback(async (): Promise<ProviderInfo[]> => {
    try {
      const list = await fetchProviders();
      providersRef.current = list;
      setProviders(list);
      return list;
    } catch {
      providersRef.current = [];
      setProviders([]);
      return [];
    }
  }, []);

  const create = useCallback(
    async (options?: { provider?: ProviderId; domain?: string }) => {
      const target = options?.provider ?? provider;
      const info = providersRef.current.find((item) => item.id === target);
      if (!info?.available) {
        setError(`${providerLabel(target)} sedang tidak tersedia. Pilih sumber lain.`);
        return;
      }

      setCreating(true);
      setError(null);
      try {
        const inbox = await createInbox({
          provider: target,
          domain: options?.domain ?? domain ?? info.domains[0] ?? undefined,
        });
        const next = addInbox(inboxesRef.current, inbox);
        commit(next, inbox.id);
        setProvider(target);
        play("success");
        toast("Alamat baru siap dipakai.");
        void refresh(true);
      } catch (err) {
        setError(errorMessage(err, "Gagal membuat alamat baru."));
      } finally {
        setCreating(false);
      }
    },
    [commit, domain, provider, refresh],
  );

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    recordTool("temp-mail");

    const stored = loadInboxes();
    setInboxes(stored);
    const wanted = loadActiveId();
    const found = stored.find((item) => item.id === wanted) ?? stored[0];

    void (async () => {
      const list = await loadProviders();
      if (found) {
        setActiveId(found.id);
        setProvider(found.provider);
        return;
      }
      const best = list.find((item) => item.available);
      if (!best) {
        setError("Semua sumber sedang tidak tersedia. Coba lagi beberapa saat lagi.");
        return;
      }
      await create({ provider: best.id, domain: best.domains[0] });
    })();
    // Boot hanya sekali; create/loadProviders stabil setelah render pertama.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    setMessages([]);
    setQuery("");
    setOpenId(null);
    void refresh(true);
    // refresh stabil; activeId satu-satunya pemicu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  useEffect(() => {
    if (activeRef.current) setProvider(activeRef.current.provider);
  }, [activeId]);

  useEffect(() => {
    const info = providers.find((item) => item.id === provider);
    const options = info?.domains ?? [];
    setDomain((current) => (options.includes(current) ? current : (options[0] ?? "")));
  }, [provider, providers]);

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => {
      setNow(Date.now());
      if (document.visibilityState === "hidden") return;
      if (Date.now() - lastFetchAt >= interval) void refresh(true);
    }, 1000);
    return () => window.clearInterval(id);
  }, [auto, interval, lastFetchAt, refresh]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        setNow(Date.now());
        void refresh(true);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);

  const openMessage = useCallback(
    async (summary: MessageSummary) => {
      play("click");
      setOpenId(summary.id);
      setDetail(null);
      setDetailError(null);
      setDetailLoading(true);
      setMessages((current) =>
        current.map((item) => (item.id === summary.id ? { ...item, seen: true } : item)),
      );
      try {
        const full = await withAuth((inbox) => fetchMessage(inbox, summary.id));
        if (openIdRef.current === summary.id) setDetail(full);
      } catch (err) {
        if (openIdRef.current === summary.id) {
          setDetailError(errorMessage(err, "Gagal membuka pesan."));
        }
      } finally {
        setDetailLoading(false);
      }
    },
    [withAuth],
  );

  const deleteOpen = useCallback(async () => {
    if (!openId) return;
    setDeleting(true);
    try {
      await withAuth((inbox) => removeMessage(inbox, openId));
      setMessages((current) => current.filter((item) => item.id !== openId));
      setOpenId(null);
      setDetail(null);
      play("success");
      toast("Pesan dihapus.");
    } catch (err) {
      toast(errorMessage(err, "Gagal menghapus pesan."), "error");
    } finally {
      setDeleting(false);
    }
  }, [openId, withAuth]);

  const removeInbox = useCallback(
    (id: string) => {
      const next = inboxesRef.current.filter((item) => item.id !== id);
      const nextActive = activeId === id ? (next[0]?.id ?? null) : activeId;
      play("click");
      commit(next, nextActive);
      if (next.length === 0) {
        setMessages([]);
        setOpenId(null);
      }
      toast("Alamat dihapus dari perangkat.");
    },
    [activeId, commit],
  );

  const copy = useCallback(async (value: string, label: string) => {
    play("click");
    const ok = await copyText(value);
    toast(ok ? `${label} disalin.` : "Gagal menyalin.", ok ? "success" : "error");
  }, []);

  const active = inboxes.find((item) => item.id === activeId) ?? null;
  const domainOptions = providers.find((item) => item.id === provider)?.domains ?? [];
  const unread = messages.filter((item) => !item.seen).length;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return messages.filter((item) => {
      if (filter === "unread" && item.seen) return false;
      if (filter === "otp" && !extractOtp(`${item.subject} ${item.intro}`)) return false;
      if (!needle) return true;
      return [item.subject, item.intro, item.from.address, item.from.name ?? ""].some((value) =>
        value.toLowerCase().includes(needle),
      );
    });
  }, [messages, query, filter]);

  const countdown = useMemo(
    () => Math.max(0, Math.ceil((interval - (now - lastFetchAt)) / 1000)),
    [interval, now, lastFetchAt],
  );

  const openSummary = messages.find((item) => item.id === openId) ?? null;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6">
      <header className="pb-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-medium tracking-[0.14em] text-fg/35 uppercase">Tool aktif</p>
          <PageControls />
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.02em] text-fg">Temp Mail</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-fg/[0.03] px-2.5 py-1 text-[11px] text-fg/50">
            <Mail size={12} strokeWidth={1.8} />
            {providerLabel(active?.provider ?? provider)}
          </span>
        </div>
        <p className="mt-1 max-w-[52ch] text-[13px] leading-relaxed text-fg/45">
          Alamat sekali pakai, kotak masuk otomatis, dan kode OTP siap disalin. Tanpa akun.
        </p>
      </header>

      <section className="edge glow-card overflow-hidden rounded-[1.5rem]">
        <div className="relative p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium tracking-wide text-fg/35">Alamat aktif</span>
            {active && (
              <span className="text-[10.5px] text-fg/25">
                dibuat {formatRelative(active.createdAt)}
              </span>
            )}
          </div>

          <p className="mt-2 font-mono text-[15px] leading-snug break-all text-fg sm:text-[17px]">
            {active?.address ?? (creating ? "Menyiapkan alamat…" : "Belum ada alamat")}
          </p>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!active}
              onClick={() => active && copy(active.address, "Alamat email")}
              className="inline-flex items-center gap-1.5 rounded-full bg-fg px-3.5 py-2 text-[12.5px] font-semibold text-ink transition hover:bg-fg/90 disabled:opacity-50"
            >
              <Copy size={13} strokeWidth={2.2} />
              Salin email
            </button>
            <button
              type="button"
              onClick={() => void create()}
              disabled={creating}
              className="inline-flex items-center gap-1.5 rounded-full border border-fg/12 bg-fg/[0.05] px-3.5 py-2 text-[12.5px] font-medium text-fg/85 transition hover:bg-fg/[0.09] disabled:opacity-50"
            >
              {creating ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Shuffle size={13} strokeWidth={2} />
              )}
              Ganti
            </button>
            {active?.password && (
              <button
                type="button"
                onClick={() => active && copy(active.password, "Password inbox")}
                className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-fg/[0.02] px-3 py-2 text-[12px] text-fg/50 transition hover:bg-fg/[0.06] hover:text-fg/80"
              >
                <KeyRound size={12} strokeWidth={2} />
                Sandi
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-hairline px-3 py-2.5">
          <div className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto">
            {inboxes.map((inbox) => {
              const isActive = inbox.id === activeId;
              return (
                <span
                  key={inbox.id}
                  className={`group inline-flex shrink-0 items-center gap-1 rounded-full border py-1 pr-1 pl-2.5 text-[11px] transition ${
                    isActive
                      ? "border-fg/20 bg-fg text-ink"
                      : "border-hairline bg-fg/[0.03] text-fg/50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!isActive) commit(inboxes, inbox.id);
                    }}
                    className="max-w-[9.5rem] truncate font-mono text-[10.5px]"
                  >
                    {inbox.address.split("@")[0]}
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${inbox.address}`}
                    onClick={() => removeInbox(inbox.id)}
                    className={`flex h-4 w-4 items-center justify-center rounded-full transition ${
                      isActive ? "hover:bg-ink/15" : "hover:bg-fg/10"
                    }`}
                  >
                    <X size={10} strokeWidth={2.5} />
                  </button>
                </span>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Tambah inbox baru"
            onClick={() => void create()}
            disabled={creating || inboxes.length >= 5}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-hairline bg-fg/[0.04] text-fg/60 transition hover:bg-fg/[0.09] hover:text-fg disabled:opacity-40"
          >
            <Plus size={13} strokeWidth={2.2} />
          </button>
        </div>
      </section>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-2 rounded-full border border-hairline bg-card px-3 py-1.5">
          <span className="text-[11px] text-fg/35">Domain</span>
          {domainOptions.length > 0 ? (
            <span className="relative inline-flex items-center">
              <select
                value={domain}
                onChange={(event) => setDomain(event.target.value)}
                className="appearance-none bg-transparent pr-4 text-[11.5px] font-medium text-fg/85 focus:outline-none"
              >
                {domainOptions.map((item) => (
                  <option key={item} value={item} className="bg-card">
                    {item}
                  </option>
                ))}
              </select>
              <ChevronDown size={11} className="pointer-events-none absolute right-0 text-fg/35" />
            </span>
          ) : (
            <span className="text-[11.5px] font-medium text-fg/55">otomatis</span>
          )}
        </label>

        <label className="inline-flex items-center gap-2 rounded-full border border-hairline bg-card px-3 py-1.5">
          <span className="text-[11px] text-fg/35">Sumber</span>
          <span className="relative inline-flex items-center">
            <select
              value={provider}
              onChange={(event) => setProvider(event.target.value as ProviderId)}
              className="appearance-none bg-transparent pr-4 text-[11.5px] font-medium text-fg/85 focus:outline-none"
            >
              {providers.length === 0 && (
                <option value={provider} className="bg-card">
                  {providerLabel(provider)}
                </option>
              )}
              {providers.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                  disabled={!item.available}
                  className="bg-card"
                >
                  {item.label}
                  {item.available ? "" : " (off)"}
                </option>
              ))}
            </select>
            <ChevronDown size={11} className="pointer-events-none absolute right-0 text-fg/35" />
          </span>
        </label>

        <span className="text-[10.5px] text-fg/25">berlaku untuk alamat berikutnya</span>
      </div>

      <section className="mt-6">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[13px] font-semibold tracking-tight text-fg/85">Kotak masuk</h2>
            {messages.length > 0 && (
              <span className="rounded-full border border-hairline bg-fg/[0.03] px-1.5 py-0.5 font-mono text-[10.5px] text-fg/45">
                {unread > 0 ? `${unread} baru` : messages.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10.5px] text-fg/25">
              {auto ? `refresh ${countdown}s` : "auto mati"}
            </span>
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={refreshing || !active}
              aria-label="Muat ulang kotak masuk"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-hairline bg-card text-fg/60 transition hover:bg-fg/[0.06] hover:text-fg disabled:opacity-40"
            >
              <RefreshCw size={12.5} strokeWidth={2} className={refreshing ? "animate-spin" : ""} />
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={auto}
              aria-label="Auto-refresh"
              onClick={() => {
                play("click");
                setAuto((value) => !value);
              }}
              className={`relative h-[22px] w-[38px] rounded-full border transition ${
                auto ? "border-fg/25 bg-fg" : "border-hairline bg-fg/[0.06]"
              }`}
            >
              <span
                className={`absolute left-[2px] top-[2px] h-[16px] w-[16px] rounded-full transition-transform duration-300 ${
                  auto ? "translate-x-[16px] bg-ink" : "translate-x-0 bg-fg/50"
                }`}
              />
            </button>
          </div>
        </div>

        <div className="relative">
          <Search size={14} strokeWidth={2} className="absolute top-1/2 left-3 -translate-y-1/2 text-fg/30" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari pengirim, subjek, atau isi singkat"
            className="w-full rounded-xl border border-hairline bg-card py-2.5 pr-9 pl-9 text-[12.5px] text-fg placeholder:text-fg/25 focus:border-fg/20 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              aria-label="Bersihkan pencarian"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-fg/35 hover:text-fg/70"
            >
              <X size={13} strokeWidth={2} />
            </button>
          )}
        </div>

        <div className="mt-2 flex items-center gap-1.5">
          {(
            [
              { id: "all", label: "Semua" },
              { id: "unread", label: "Belum dibaca" },
              { id: "otp", label: "Berisi OTP" },
            ] as Array<{ id: Filter; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                filter === item.id
                  ? "border border-fg/20 bg-fg/[0.09] text-fg"
                  : "border border-transparent text-fg/35 hover:text-fg/60"
              }`}
            >
              {item.label}
            </button>
          ))}

          <div className="ml-auto flex items-center gap-1 text-[10.5px] text-fg/25">
            <select
              value={interval}
              onChange={(event) => setInterval(Number(event.target.value))}
              aria-label="Jarak auto-refresh"
              className="appearance-none bg-transparent text-right text-[10.5px] text-fg/40 focus:outline-none"
            >
              {REFRESH_STEPS.map((step) => (
                <option key={step} value={step * 1000} className="bg-card">
                  {step}s
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-400/15 bg-red-400/[0.06] px-3 py-2.5">
            <AlertCircle size={13} strokeWidth={2} className="mt-0.5 shrink-0 text-danger" />
            <p className="flex-1 text-[11.5px] leading-relaxed text-danger">{error}</p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="shrink-0 text-[11px] font-medium text-danger underline-offset-2 hover:underline"
            >
              Coba
            </button>
          </div>
        )}

        <div className="mt-3 overflow-hidden rounded-2xl border border-hairline bg-card">
          {refreshing && messages.length === 0 ? (
            <ul className="divide-y divide-hairline">
              {[0, 1, 2].map((key) => (
                <li key={key} className="flex items-center gap-3 px-4 py-3.5">
                  <span className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-fg/[0.06]" />
                  <span className="flex-1 space-y-1.5">
                    <span className="block h-2.5 w-1/3 animate-pulse rounded bg-fg/[0.07]" />
                    <span className="block h-2.5 w-2/3 animate-pulse rounded bg-fg/[0.05]" />
                  </span>
                </li>
              ))}
            </ul>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-hairline bg-fg/[0.02] text-fg/25">
                <InboxIcon size={18} strokeWidth={1.6} />
              </span>
              <p className="text-[12.5px] font-medium text-fg/55">
                {messages.length === 0 ? "Kotak masuk masih kosong" : "Tidak ada pesan yang cocok"}
              </p>
              <p className="max-w-[34ch] text-[11.5px] leading-relaxed text-fg/30">
                {messages.length === 0
                  ? "Pesan baru muncul otomatis di sini. Salin alamat di atas lalu gunakan untuk pendaftaran."
                  : "Coba kata kunci lain atau ubah filter."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-hairline">
              {visible.map((item) => {
                const otp = extractOtp(`${item.subject} ${item.intro}`);
                const sender = item.from.name || item.from.address;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => void openMessage(item)}
                      className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-fg/[0.025]"
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11.5px] font-semibold uppercase ${
                          item.seen
                            ? "border-hairline bg-fg/[0.03] text-fg/35"
                            : "border-fg/20 bg-fg text-ink"
                        }`}
                      >
                        {sender.slice(0, 1)}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span
                            className={`truncate text-[12.5px] ${
                              item.seen ? "font-medium text-fg/60" : "font-semibold text-fg"
                            }`}
                          >
                            {sender}
                          </span>
                          {!item.seen && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-fg/80" />}
                          {item.hasAttachments && (
                            <Paperclip size={10} className="shrink-0 text-fg/25" />
                          )}
                        </span>
                        <span className="mt-0.5 block truncate text-[12px] text-fg/70">
                          {item.subject || "(tanpa subjek)"}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-fg/30">{item.intro}</span>
                      </span>

                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-[10.5px] text-fg/28">{formatTime(item.createdAt)}</span>
                        {otp && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-fg/15 bg-fg/[0.07] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fg/90">
                            <KeyRound size={9} strokeWidth={2.2} />
                            {otp}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <p className="mt-3 flex items-start gap-1.5 px-1 text-[10.5px] leading-relaxed text-fg/22">
          <Trash2 size={11} className="mt-0.5 shrink-0" />
          Jangan pakai alamat sementara untuk akun penting. Pesan disimpan oleh penyedia email
          pihak ketiga, bukan oleh Nano Tool+.
        </p>
      </section>

      {openSummary && (
        <MessageDrawer
          summary={openSummary}
          detail={detail}
          loading={detailLoading}
          error={detailError}
          deleting={deleting}
          onClose={() => {
            setOpenId(null);
            setDetail(null);
          }}
          onDelete={() => void deleteOpen()}
        />
      )}
    </main>
  );
}
