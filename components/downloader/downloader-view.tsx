"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowUpRight,
  Clipboard,
  ClipboardPaste,
  Clock,
  Download,
  Image as ImageIcon,
  Loader,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { PlatformIcon } from "./platform-icon";
import { PageControls } from "@/components/page-controls";
import { toast } from "@/components/toast";
import {
  DownloadClientError,
  resolveMedia,
} from "@/lib/downloader/client";
import {
  LEVEL_LABEL,
  PLATFORMS,
  PLATFORM_MAP,
  detectPlatform,
  normalizeUrl,
  platformLabel,
  type PlatformId,
  type PlatformLevel,
} from "@/lib/downloader/platforms";
import {
  clearHistory,
  pushHistory,
  readHistory,
  removeHistory,
  type HistoryEntry,
} from "@/lib/downloader/history";
import type { DownloadResult, MediaOption } from "@/lib/downloader/types";
import { fileName, formatBytes, formatDuration } from "@/lib/downloader/util";
import { cn, copyText, formatRelative } from "@/lib/utils";
import { recordTool } from "@/lib/recent";
import { play } from "@/lib/sound";

type Failure = { message: string; hint?: string; code: string };

const FORMAT_LABEL: Record<string, string> = {
  mp4: "MP4",
  webm: "WEBM",
  mp3: "MP3",
  m4a: "M4A",
  jpg: "JPG",
  png: "PNG",
};

const LEVEL_TEXT: Record<PlatformLevel, string> = {
  full: "Penuh",
  partial: "Sebagian",
  preview: "Preview",
};

const LEVEL_SHORT: Record<PlatformLevel, string> = {
  full: "Siap",
  partial: "Sebagian",
  preview: "Preview",
};

const LEVEL_DOT: Record<PlatformLevel, string> = {
  full: "bg-success",
  partial: "bg-amber-400",
  preview: "bg-fg/30",
};

function usableExample(example: string): boolean {
  return !example.includes("…");
}

function proxied(option: MediaOption, title: string, author?: string): string {
  const params = new URLSearchParams({
    u: option.url,
    n: fileName(title, option.format, author),
  });
  return `/api/downloader/file?${params.toString()}`;
}

function thumbOf(url: string | undefined): string | undefined {
  if (!url) return undefined;
  return url.startsWith("http://") ? `https://${url.slice(7)}` : url;
}

export function DownloaderView({ initialPlatform = null }: { initialPlatform?: PlatformId | null }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DownloadResult | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [selected, setSelected] = useState<PlatformId | null>(initialPlatform);

  const detected = useMemo(() => detectPlatform(url), [url]);
  const valid = useMemo(() => Boolean(normalizeUrl(url)), [url]);
  const activePlatform = detected ?? selected;
  const previousDetected = useRef<PlatformId | null>(null);

  useEffect(() => {
    recordTool("downloader");
    setHistory(readHistory());
  }, []);

  // Suara lembut saat platform baru saja dikenali dari tautan yang ditempel/diketik.
  useEffect(() => {
    if (detected && detected !== previousDetected.current) {
      play("success");
    }
    previousDetected.current = detected;
  }, [detected]);

  const run = useCallback(
    async (raw: string) => {
      const normalized = normalizeUrl(raw);
      if (!normalized) {
        setFailure({
          message: "Tautan belum valid.",
          hint: "Tempel URL lengkap yang diawali https://",
          code: "invalid_url",
        });
        return;
      }

      play("click");
      setBusy(true);
      setFailure(null);
      setResult(null);
      window.setTimeout(() => {
        document.getElementById("dl-hasil")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 30);

      try {
        const data = await resolveMedia(normalized, detectPlatform(normalized));
        setResult(data);
        play(data.previewOnly ? "click" : "success");
        setHistory((current) =>
          pushHistory(current, {
            url: data.sourceUrl,
            platform: data.platform,
            title: data.title,
            thumbnail: data.thumbnail,
            author: data.author,
          }),
        );
        toast(
          data.previewOnly ? "Preview siap." : "Media siap diunduh.",
          data.previewOnly ? "info" : "success",
        );
      } catch (error) {
        const problem =
          error instanceof DownloadClientError
            ? error
            : new DownloadClientError("Gagal mengambil media dari tautan ini.");
        setFailure({ message: problem.message, hint: problem.hint, code: problem.code });
        toast("Tautan belum bisa dibaca.", "error");
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const paste = useCallback(async () => {
    play("click");
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) {
        toast("Clipboard kosong.", "info");
        return;
      }
      setUrl(text);
      toast("Tautan ditempel.");
    } catch {
      toast("Browser menolak akses clipboard. Tempel manual.", "error");
    }
  }, []);

  const clear = useCallback(() => {
    setUrl("");
    setResult(null);
    setFailure(null);
  }, []);

  const fillExample = useCallback((example: string) => {
    setUrl(example);
    setResult(null);
    setFailure(null);
    play("success");
  }, []);

  const download = useCallback((option: MediaOption, from: DownloadResult) => {
    play("click");
    if (option.proxy) {
      window.location.assign(proxied(option, from.title, from.author));
      toast("Unduhan dimulai.");
      return;
    }
    window.open(option.url, "_blank", "noopener,noreferrer");
    toast("Media dibuka di tab baru.", "info");
  }, []);

  const copy = useCallback(async (value: string, message: string) => {
    const ok = await copyText(value);
    toast(ok ? message : "Gagal menyalin.", ok ? "success" : "error");
  }, []);

  const activeInfo = activePlatform ? PLATFORM_MAP[activePlatform] : null;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6">
      <header className="pb-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-medium tracking-[0.14em] text-fg/35 uppercase">Tool aktif</p>
          <PageControls />
        </div>
        <div className="mt-1.5 flex items-start justify-between gap-3">
          <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.02em] text-fg">
            All Downloader
          </h1>
          <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-fg/12 bg-fg/[0.05] px-2.5 py-1 text-[10.5px] font-medium text-fg/65">
            <PlatformIcon platform={null} size={12} />
            18 platform
          </span>
        </div>
        <p className="mt-1.5 max-w-[56ch] text-[13px] leading-relaxed text-fg/50">
          Satu kolom untuk 18 platform. Tempel tautan, platform dikenali otomatis, lalu preview dan pilihan
          format muncul sesuai dukungan platformnya.
        </p>
      </header>

      <section className="edge glow-card rounded-[1.5rem] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="dl-url" className="text-[10.5px] font-medium tracking-[0.14em] text-fg/40 uppercase">
            Tautan
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void paste()}
              className="press inline-flex items-center gap-1.5 rounded-full border border-hairline bg-fg/[0.04] px-2.5 py-1 text-[11px] font-medium text-fg/70 hover:border-fg/20 hover:text-fg"
            >
              <ClipboardPaste size={12} strokeWidth={1.9} />
              Tempel
            </button>
            <button
              type="button"
              onClick={clear}
              disabled={url.length === 0}
              className="press inline-flex items-center gap-1.5 rounded-full border border-hairline bg-fg/[0.02] px-2.5 py-1 text-[11px] font-medium text-fg/50 hover:border-fg/15 hover:text-fg/85 disabled:opacity-35"
            >
              <X size={12} strokeWidth={2} />
              Bersihkan
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-2 rounded-2xl border border-hairline bg-field px-3 transition-colors focus-within:border-fg/25">
          <PlatformIcon platform={detected} size={15} className="shrink-0 text-fg/40" />
          <input
            id="dl-url"
            name="url"
            type="url"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !busy) void run(url);
            }}
            placeholder="Tempel tautan TikTok, YouTube, Instagram, X…"
            className="h-11 w-full min-w-0 bg-transparent text-[13.5px] text-fg placeholder:text-fg/30 focus:outline-none"
          />
          {url.length > 0 && (
            <button
              type="button"
              aria-label="Kosongkan kolom"
              onClick={clear}
              className="press -mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-fg/40 hover:bg-fg/10 hover:text-fg"
            >
              <X size={13} strokeWidth={2.2} />
            </button>
          )}
        </div>

        <div className="mt-3 flex min-h-[26px] flex-wrap items-center gap-2">
          {detected ? (
            <>
              <span
                key={detected}
                className="badge-in inline-flex items-center gap-1.5 rounded-full border border-fg/20 bg-fg/[0.08] px-2.5 py-1 text-[11.5px] font-semibold text-fg"
              >
                <PlatformIcon platform={detected} size={12} />
                {platformLabel(detected)}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10.5px] text-fg/45">
                <span className={cn("h-1.5 w-1.5 rounded-full", LEVEL_DOT[PLATFORM_MAP[detected].level])} />
                {LEVEL_LABEL[PLATFORM_MAP[detected].level]}
              </span>
            </>
          ) : url.trim() ? (
            <span className="badge-in inline-flex items-center gap-1.5 rounded-full border border-hairline bg-fg/[0.03] px-2.5 py-1 text-[11.5px] font-medium text-fg/60">
              Tautan umum
            </span>
          ) : (
            <span className="text-[11px] text-fg/35">Deteksi otomatis untuk 18 platform</span>
          )}
        </div>

        {detected && PLATFORM_MAP[detected] && (
          <p className="badge-in mt-1 text-[11px] leading-relaxed text-fg/40">{PLATFORM_MAP[detected].note}</p>
        )}

        <button
          type="button"
          onClick={() => void run(url)}
          disabled={!valid || busy}
          className="press mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-fg text-[13.5px] font-semibold text-ink hover:bg-fg/90 disabled:bg-fg/10 disabled:text-fg/40"
        >
          {busy ? (
            <Loader size={16} strokeWidth={2.4} className="animate-spin" />
          ) : (
            <Download size={16} strokeWidth={2.2} />
          )}
          {busy ? "Mengambil media…" : "Ambil media"}
        </button>
      </section>

      <div id="dl-hasil" className="mt-4 space-y-4 scroll-mt-4">
        {busy && <ResultSkeleton />}

        {!busy && failure && (
          <FailureCard
            failure={failure}
            onRetry={() => void run(url)}
            onOpen={() => window.open(url, "_blank", "noopener,noreferrer")}
          />
        )}

        {!busy && result && (
          <ResultCard
            result={result}
            onDownload={(option) => download(option, result)}
            onCopy={copy}
            onRetry={() => void run(url)}
          />
        )}
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-[13px] font-semibold tracking-tight text-fg/85">18 platform didukung</h2>
            <p className="mt-0.5 text-[11px] text-fg/35">Ketuk platform untuk melihat contoh dan catatannya.</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {PLATFORMS.map((platform) => {
            const active = activePlatform === platform.id;
            const selectedOnly = selected === platform.id && !detected;
            return (
              <button
                key={platform.id}
                type="button"
                aria-pressed={selected === platform.id}
                title={platform.note}
                onClick={() => {
                  play("click");
                  setSelected((current) => (current === platform.id ? null : platform.id));
                }}
                className={cn(
                  "press group flex min-w-0 flex-col items-start gap-1.5 rounded-xl border px-2.5 py-2.5 text-left",
                  active
                    ? "border-fg/25 bg-fg/[0.07] shadow-[0_0_0_1px_var(--hairline-2),inset_0_1px_0_var(--hairline)]"
                    : "border-hairline bg-card/70 hover:border-fg/20 hover:bg-card-2",
                  selectedOnly && "border-fg/25",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-lg border transition-colors",
                    active
                      ? "border-fg/20 bg-fg text-ink"
                      : "border-hairline bg-fg/[0.04] text-fg/60 group-hover:text-fg/85",
                  )}
                >
                  <PlatformIcon platform={platform.id} size={13} />
                </span>
                <span className="min-w-0 w-full">
                  <span className="block truncate text-[11.5px] font-medium text-fg/90">{platform.label}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-[10px] text-fg/45">
                    <span className={cn("h-1 w-1 shrink-0 rounded-full", LEVEL_DOT[platform.level])} />
                    {LEVEL_SHORT[platform.level]}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[10.5px] text-fg/40">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            Siap unduh penuh
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            Sebagian (cuplikan / stream terpisah)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-fg/30" />
            Preview saja
          </span>
        </div>

        {activeInfo && (
          <div className="badge-in edge mt-3 rounded-2xl p-3.5">
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-fg/[0.05] text-fg/75">
                <PlatformIcon platform={activeInfo.id} size={15} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13px] font-semibold tracking-tight text-fg">{activeInfo.label}</p>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-fg/[0.03] px-2 py-0.5 text-[10px] font-medium text-fg/55">
                    <span className={cn("h-1 w-1 rounded-full", LEVEL_DOT[activeInfo.level])} />
                    {LEVEL_LABEL[activeInfo.level]}
                  </span>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-fg/50">{activeInfo.note}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeInfo.examples.map((example) =>
                    usableExample(example) ? (
                      <button
                        key={example}
                        type="button"
                        onClick={() => fillExample(example)}
                        className="press inline-flex max-w-full items-center gap-1 rounded-lg border border-hairline bg-fg/[0.03] px-2 py-1 font-mono text-[10.5px] text-fg/65 hover:border-fg/20 hover:text-fg"
                      >
                        <Clipboard size={10} strokeWidth={2} className="shrink-0" />
                        <span className="truncate">Pakai contoh: {example.replace(/^https:\/\//, "")}</span>
                      </button>
                    ) : null,
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section className="mt-8">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-[13px] font-semibold tracking-tight text-fg/85">Riwayat unduhan</h2>
            <button
              type="button"
              onClick={() => {
                setHistory(clearHistory());
                toast("Riwayat dihapus.", "info");
              }}
              className="press inline-flex items-center gap-1 text-[11px] text-fg/40 hover:text-fg/75"
            >
              <Trash2 size={11.5} strokeWidth={1.9} />
              Hapus semua
            </button>
          </div>

          <ul className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-card/70">
            {history.map((entry) => (
              <li key={entry.id} className="flex items-center gap-3 p-2.5">
                <span className="relative flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-hairline bg-field">
                  <PlatformIcon platform={entry.platform} size={15} className="text-fg/35" />
                  {entry.thumbnail && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumbOf(entry.thumbnail)}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  )}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setUrl(entry.url);
                    setResult(null);
                    setFailure(null);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="block truncate text-[12.5px] font-medium text-fg/90">{entry.title}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-fg/40">
                    <PlatformIcon platform={entry.platform} size={10} />
                    {entry.platform ? platformLabel(entry.platform) : "Tautan umum"}
                    <span className="text-fg/25">·</span>
                    <Clock size={10} />
                    {formatRelative(new Date(entry.at).toISOString())}
                  </span>
                </button>

                <a
                  href={entry.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Buka sumber"
                  className="press flex h-7 w-7 items-center justify-center rounded-full border border-hairline text-fg/50 hover:border-fg/20 hover:text-fg"
                >
                  <ArrowUpRight size={13} strokeWidth={2} />
                </a>
                <button
                  type="button"
                  aria-label={`Hapus ${entry.title}`}
                  onClick={() => setHistory(removeHistory(history, entry.id))}
                  className="press flex h-7 w-7 items-center justify-center rounded-full border border-hairline text-fg/40 hover:border-danger/30 hover:text-danger"
                >
                  <X size={13} strokeWidth={2} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 rounded-2xl border border-hairline bg-fg/[0.02] px-4 py-3.5 text-[11.5px] leading-relaxed text-fg/40">
        Unduh hanya konten yang kamu berhak pakai. Tautan media dari platform berlaku sementara dan bisa kedaluwarsa
        kapan saja. Nano Tool+ tidak menyimpan berkas di servernya.
      </p>
    </main>
  );
}

function ResultSkeleton() {
  return (
    <div className="edge rounded-[1.5rem] p-4" aria-hidden>
      <div className="flex items-start gap-3">
        <div className="shimmer h-20 w-28 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1 space-y-2 py-1">
          <div className="shimmer h-3 w-4/5 rounded-full" />
          <div className="shimmer h-3 w-3/5 rounded-full" />
          <div className="shimmer h-3 w-2/5 rounded-full" />
        </div>
      </div>
      <div className="shimmer mt-4 h-11 w-full rounded-2xl" />
      <div className="shimmer mt-2 h-10 w-full rounded-xl" />
    </div>
  );
}

function FailureCard({
  failure,
  onRetry,
  onOpen,
}: {
  failure: Failure;
  onRetry: () => void;
  onOpen: () => void;
}) {
  return (
    <div className="result-in rounded-[1.5rem] border border-danger/25 bg-danger/[0.06] p-4">
      <div className="flex items-start gap-2.5">
        <AlertCircle size={16} strokeWidth={1.9} className="mt-0.5 shrink-0 text-danger" />
        <div className="min-w-0">
          <p className="text-[13px] leading-snug font-medium text-fg/90">{failure.message}</p>
          {failure.hint && <p className="mt-1 text-[11.5px] leading-relaxed text-fg/55">{failure.hint}</p>}
          {failure.code === "rate_limited" && (
            <p className="mt-1 text-[11.5px] text-fg/55">Tunggu sebentar, lalu coba lagi.</p>
          )}
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="press inline-flex items-center gap-1.5 rounded-full bg-fg px-3 py-1.5 text-[11.5px] font-semibold text-ink"
        >
          <RotateCcw size={12} strokeWidth={2.2} />
          Coba lagi
        </button>
        <button
          type="button"
          onClick={onOpen}
          className="press inline-flex items-center gap-1.5 rounded-full border border-fg/15 bg-fg/[0.04] px-3 py-1.5 text-[11.5px] font-medium text-fg/85"
        >
          <ArrowUpRight size={12} strokeWidth={2} />
          Buka tautan
        </button>
      </div>
    </div>
  );
}

function ResultCard({
  result,
  onDownload,
  onCopy,
  onRetry,
}: {
  result: DownloadResult;
  onDownload: (option: MediaOption) => void;
  onCopy: (value: string, message: string) => void;
  onRetry: () => void;
}) {
  const duration = formatDuration(result.durationSec);

  return (
    <article className="edge result-in overflow-hidden rounded-[1.5rem]">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-field sm:aspect-[16/9]">
        {result.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumbOf(result.thumbnail)} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-fg/15">
            <ImageIcon size={28} strokeWidth={1.4} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0e] via-[#0b0b0e]/25 to-transparent" />

        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-md">
            <PlatformIcon platform={result.platform} size={11} />
            {result.platform ? platformLabel(result.platform) : "Tautan umum"}
          </span>
          {duration && (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-2 py-1 text-[10.5px] font-medium text-white/85 backdrop-blur-md">
              <Play size={9} strokeWidth={2.4} />
              {duration}
            </span>
          )}
        </div>

        {result.options.length === 0 && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-2 py-1 text-[10.5px] font-medium text-white/80 backdrop-blur-md">
            <Sparkles size={10} strokeWidth={2} />
            Preview saja
          </span>
        )}
      </div>

      <div className="p-4">
        <h2 className="line-clamp-2 text-[15px] leading-snug font-semibold tracking-tight text-fg">{result.title}</h2>
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11.5px] text-fg/50">
          {result.author && <span className="truncate">{result.author}</span>}
          {result.author && <span className="text-fg/25">·</span>}
          <span>{result.providerLabel}</span>
          {result.description && (
            <>
              <span className="text-fg/25">·</span>
              <span className="line-clamp-1">{result.description}</span>
            </>
          )}
        </p>

        {result.options.length > 0 ? (
          <div className="mt-3.5 space-y-2">
            {result.options.map((option, index) => {
              const size = formatBytes(option.sizeBytes ?? 0);
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onDownload(option)}
                  className={cn(
                    "press flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left",
                    index === 0
                      ? "bg-fg text-ink hover:bg-fg/90"
                      : "border border-hairline bg-fg/[0.03] text-fg hover:border-fg/20 hover:bg-fg/[0.06]",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-semibold">{option.label}</span>
                    <span
                      className={cn(
                        "mt-0.5 block text-[10.5px]",
                        index === 0 ? "text-ink/65" : "text-fg/45",
                      )}
                    >
                      {FORMAT_LABEL[option.format] ?? option.format.toUpperCase()}
                      {option.quality ? ` · ${option.quality}` : ""}
                      {size ? ` · ${size}` : ""}
                    </span>
                  </span>
                  <ArrowDownToLine size={16} strokeWidth={2.1} className="shrink-0" />
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-3.5 rounded-xl border border-dashed border-fg/15 bg-fg/[0.02] px-3 py-3 text-[11.5px] leading-relaxed text-fg/50">
            Belum ada berkas yang bisa diunduh dari tautan ini. Pakai tombol di bawah untuk membuka sumbernya,
            atau coba lagi nanti.
          </p>
        )}

        {result.note && <p className="mt-2.5 text-[10.5px] leading-relaxed text-fg/40">{result.note}</p>}

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <a
            href={result.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="press inline-flex items-center gap-1.5 rounded-full border border-hairline bg-fg/[0.04] px-3 py-1.5 text-[11.5px] font-medium text-fg/85 hover:border-fg/20 hover:text-fg"
          >
            <ArrowUpRight size={12} strokeWidth={2} />
            Buka sumber
          </a>
          <button
            type="button"
            onClick={() =>
              onCopy(
                result.options[0]?.url ?? result.sourceUrl,
                result.options[0] ? "Tautan media disalin." : "Tautan sumber disalin.",
              )
            }
            className="press inline-flex items-center gap-1.5 rounded-full border border-hairline bg-fg/[0.04] px-3 py-1.5 text-[11.5px] font-medium text-fg/75 hover:border-fg/20 hover:text-fg"
          >
            <Clipboard size={12} strokeWidth={2} />
            Salin tautan
          </button>
          <button
            type="button"
            onClick={onRetry}
            aria-label="Muat ulang hasil"
            className="press flex h-7 w-7 items-center justify-center rounded-full border border-hairline text-fg/50 hover:border-fg/20 hover:text-fg"
          >
            <RotateCcw size={12} strokeWidth={2} />
          </button>
        </div>
      </div>
    </article>
  );
}
