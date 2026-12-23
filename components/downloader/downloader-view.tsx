"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowUpRight,
  ChevronRight,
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
import { toast } from "@/components/toast";
import {
  DownloadClientError,
  fetchCapabilities,
  resolveMedia,
  type Capabilities,
} from "@/lib/downloader/client";
import {
  PLATFORMS,
  PLATFORM_MAP,
  detectPlatform,
  normalizeUrl,
  platformHref,
  platformLabel,
  type PlatformId,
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

type Failure = { message: string; hint?: string; code: string };

const FORMAT_LABEL: Record<string, string> = {
  mp4: "MP4",
  webm: "WEBM",
  mp3: "MP3",
  m4a: "M4A",
  jpg: "JPG",
  png: "PNG",
};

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

function levelText(platform: PlatformId, caps: Capabilities | null): string {
  const info = PLATFORM_MAP[platform];
  if (info.level === "full") return "Penuh";
  if (info.cobalt && caps?.cobalt) return "Cobalt";
  return "Preview";
}

export function DownloaderView({ preset }: { preset?: PlatformId }) {
  const presetInfo = preset ? PLATFORM_MAP[preset] : null;

  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DownloadResult | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [caps, setCaps] = useState<Capabilities | null>(null);

  const detected = useMemo(() => detectPlatform(url), [url]);
  const valid = useMemo(() => Boolean(normalizeUrl(url)), [url]);
  const activePlatform = detected ?? preset ?? null;

  useEffect(() => {
    recordTool("downloader");
    if (preset) recordTool(preset);
    setHistory(readHistory());
    void (async () => {
      try {
        setCaps(await fetchCapabilities());
      } catch {
        // Kemampuan server hanya pelengkap; tanpa itu UI tetap berjalan.
      }
    })();
  }, []);

  const run = useCallback(
    async (raw: string) => {
      const normalized = normalizeUrl(raw);
      if (!normalized) {
        setFailure({ message: "Tautan belum valid.", hint: "Tempel URL lengkap yang diawali https://", code: "invalid_url" });
        return;
      }

      setBusy(true);
      setFailure(null);
      setResult(null);

      try {
        const data = await resolveMedia(normalized, preset ?? null);
        setResult(data);
        setHistory((current) =>
          pushHistory(current, {
            url: data.sourceUrl,
            platform: data.platform,
            title: data.title,
            thumbnail: data.thumbnail,
            author: data.author,
          }),
        );
        toast(data.previewOnly ? "Preview siap." : "Media siap diunduh.", data.previewOnly ? "info" : "success");
      } catch (error) {
        const problem =
          error instanceof DownloadClientError
            ? error
            : new DownloadClientError("Gagal mengambil media dari tautan ini.");
        setFailure({ message: problem.message, hint: problem.hint, code: problem.code });
      } finally {
        setBusy(false);
      }
    },
    [preset],
  );

  const paste = useCallback(async () => {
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

  const download = useCallback(
    (option: MediaOption, from: DownloadResult) => {
      if (option.proxy) {
        window.location.assign(proxied(option, from.title, from.author));
        toast("Unduhan dimulai.");
        return;
      }
      window.open(option.url, "_blank", "noopener,noreferrer");
      toast("Media dibuka di tab baru.", "info");
    },
    [],
  );

  const copy = useCallback(async (value: string, message: string) => {
    const ok = await copyText(value);
    toast(ok ? message : "Gagal menyalin.", ok ? "success" : "error");
  }, []);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6">
      <header className="pb-5">
        <p className="text-[11px] font-medium tracking-[0.14em] text-white/30 uppercase">Tool aktif</p>
        <div className="mt-1.5 flex items-start justify-between gap-3">
          <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.02em] text-white">
            {presetInfo ? `${presetInfo.label} Downloader` : "Media Downloader"}
          </h1>
          <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[10.5px] font-medium text-white/60">
            <PlatformIcon platform={preset ?? null} size={12} />
            {presetInfo ? "Preset" : "18 platform"}
          </span>
        </div>
        <p className="mt-1.5 max-w-[54ch] text-[13px] leading-relaxed text-white/45">
          {presetInfo
            ? presetInfo.note
            : "Tempel satu tautan. Platform dikenali otomatis, lalu preview dan pilihan format muncul bila tersedia."}
        </p>
      </header>

      <section className="edge glow-card rounded-[1.5rem] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="dl-url" className="text-[10.5px] font-medium tracking-[0.14em] text-white/35 uppercase">
            Tautan
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void paste()}
              className="press inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-white/70 hover:border-white/20 hover:text-white"
            >
              <ClipboardPaste size={12} strokeWidth={1.9} />
              Tempel
            </button>
            <button
              type="button"
              onClick={clear}
              disabled={url.length === 0}
              className="press inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white/[0.02] px-2.5 py-1 text-[11px] font-medium text-white/45 hover:border-white/15 hover:text-white/80 disabled:opacity-35"
            >
              <X size={12} strokeWidth={2} />
              Bersihkan
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-2 rounded-2xl border border-hairline bg-[#0d0d10] px-3 transition focus-within:border-white/25 focus-within:bg-[#101014]">
          <PlatformIcon platform={detected} size={15} className="shrink-0 text-white/35" />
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
            placeholder="Tempel tautan TikTok, YouTube, Instagram…"
            className="h-11 w-full min-w-0 bg-transparent text-[13.5px] text-white placeholder:text-white/25 focus:outline-none"
          />
          {url.length > 0 && (
            <button
              type="button"
              aria-label="Kosongkan kolom"
              onClick={clear}
              className="press -mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/35 hover:bg-white/10 hover:text-white"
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
                className="badge-in inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.09] px-2.5 py-1 text-[11.5px] font-semibold text-white"
              >
                <PlatformIcon platform={detected} size={12} />
                {platformLabel(detected)}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10.5px] text-white/40">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    PLATFORM_MAP[detected].level === "full" ? "bg-emerald-300/90" : "bg-white/30",
                  )}
                />
                {levelText(detected, caps)}
              </span>
            </>
          ) : url.trim() ? (
            <span className="badge-in inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white/[0.03] px-2.5 py-1 text-[11.5px] font-medium text-white/55">
              Tautan umum
            </span>
          ) : (
            <span className="text-[11px] text-white/25">Deteksi otomatis untuk 18 platform</span>
          )}
        </div>

        {detected && activePlatform && PLATFORM_MAP[activePlatform]?.note && (
          <p className="badge-in mt-1 text-[11px] leading-relaxed text-white/30">{PLATFORM_MAP[activePlatform].note}</p>
        )}

        <button
          type="button"
          onClick={() => void run(url)}
          disabled={!valid || busy}
          className="press mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[13.5px] font-semibold text-[#09090b] transition hover:bg-white/90 disabled:bg-white/10 disabled:text-white/35"
        >
          {busy ? (
            <Loader size={16} strokeWidth={2.4} className="animate-spin" />
          ) : (
            <Download size={16} strokeWidth={2.2} />
          )}
          {busy ? "Mengambil media…" : "Ambil media"}
        </button>

        {presetInfo && (
          <div className="mt-3.5">
            <p className="text-[10.5px] tracking-[0.12em] text-white/25 uppercase">Contoh format</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {presetInfo.examples.map((example) => {
                const usable = !example.includes("…");
                return (
                  <button
                    key={example}
                    type="button"
                    disabled={!usable}
                    onClick={() => setUrl(example)}
                    className={cn(
                      "max-w-full truncate rounded-lg border px-2 py-1 font-mono text-[10.5px]",
                      usable
                        ? "border-hairline bg-white/[0.03] text-white/55 hover:border-white/20 hover:text-white"
                        : "border-dashed border-hairline/70 text-white/25",
                    )}
                  >
                    {example.replace(/^https:\/\//, "")}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <div className="mt-4 space-y-4">
        {busy && <ResultSkeleton />}

        {!busy && failure && (
          <FailureCard failure={failure} onRetry={() => void run(url)} onOpen={() => window.open(url, "_blank", "noopener,noreferrer")} />
        )}

        {!busy && result && (
          <ResultCard
            result={result}
            preset={preset ?? null}
            onDownload={(option) => download(option, result)}
            onCopy={copy}
            onRetry={() => void run(url)}
          />
        )}
      </div>

      {history.length > 0 && (
        <section className="mt-8">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-[13px] font-semibold tracking-tight text-white/80">Riwayat unduhan</h2>
            <button
              type="button"
              onClick={() => {
                setHistory(clearHistory());
                toast("Riwayat dihapus.", "info");
              }}
              className="inline-flex items-center gap-1 text-[11px] text-white/35 hover:text-white/70"
            >
              <Trash2 size={11.5} strokeWidth={1.9} />
              Hapus semua
            </button>
          </div>

          <ul className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-card/70">
            {history.map((entry) => (
              <li key={entry.id} className="flex items-center gap-3 p-2.5">
                <span className="relative flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-hairline bg-[#101013]">
                  <PlatformIcon platform={entry.platform} size={15} className="text-white/30" />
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
                  <span className="block truncate text-[12.5px] font-medium text-white/85">{entry.title}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-white/35">
                    <PlatformIcon platform={entry.platform} size={10} />
                    {entry.platform ? platformLabel(entry.platform) : "Tautan umum"}
                    <span className="text-white/20">·</span>
                    <Clock size={10} />
                    {formatRelative(new Date(entry.at).toISOString())}
                  </span>
                </button>

                <a
                  href={entry.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Buka sumber"
                  className="press flex h-7 w-7 items-center justify-center rounded-full border border-hairline text-white/45 hover:border-white/20 hover:text-white"
                >
                  <ArrowUpRight size={13} strokeWidth={2} />
                </a>
                <button
                  type="button"
                  aria-label={`Hapus ${entry.title}`}
                  onClick={() => setHistory(removeHistory(history, entry.id))}
                  className="press flex h-7 w-7 items-center justify-center rounded-full border border-hairline text-white/35 hover:border-red-400/30 hover:text-red-200/80"
                >
                  <X size={13} strokeWidth={2} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!presetInfo && (
        <section className="mt-8">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-[13px] font-semibold tracking-tight text-white/80">Platform</h2>
            <span className="text-[11px] text-white/30">{PLATFORMS.length} didukung</span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PLATFORMS.map((platform) => {
              const level = platform.level === "full" ? "full" : platform.cobalt && caps?.cobalt ? "cobalt" : "preview";
              const body = (
                <div className="press flex items-center gap-2.5 rounded-xl border border-hairline bg-card/80 px-2.5 py-2.5 transition hover:border-white/20 hover:bg-card-2">
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border",
                      level === "full"
                        ? "border-white/20 bg-white text-[#09090b]"
                        : "border-hairline bg-white/[0.04] text-white/55",
                    )}
                  >
                    <PlatformIcon platform={platform.id} size={13} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-medium text-white/85">{platform.label}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-[10px] text-white/35">
                      <span
                        className={cn(
                          "h-1 w-1 rounded-full",
                          level === "full" ? "bg-emerald-300/90" : level === "cobalt" ? "bg-indigo-300/80" : "bg-white/25",
                        )}
                      />
                      {level === "full" ? "Siap unduh" : level === "cobalt" ? "Lewat Cobalt" : "Preview"}
                    </span>
                  </span>
                  {platform.preset && <ChevronRight size={13} strokeWidth={2} className="shrink-0 text-white/25" />}
                </div>
              );

              return platform.preset ? (
                <Link key={platform.id} href={platformHref(platform.id)} title={platform.note}>
                  {body}
                </Link>
              ) : (
                <div key={platform.id} title={platform.note}>
                  {body}
                </div>
              );
            })}
          </div>

          <p className="mt-3 text-[11px] leading-relaxed text-white/30">
            <span className="text-white/45">Siap unduh</span> berarti berkas media langsung tersedia.{" "}
            <span className="text-white/45">Lewat Cobalt</span> perlu <code className="font-mono text-[10.5px]">COBALT_API_URL</code>{" "}
            di server. <span className="text-white/45">Preview</span> menampilkan judul, sampul, dan tautan sumber apa adanya.
          </p>
        </section>
      )}

      <p className="mt-8 rounded-2xl border border-hairline bg-white/[0.015] px-4 py-3.5 text-[11.5px] leading-relaxed text-white/32">
        Unduh hanya konten yang kamu berhak pakai. Tautan media dari platform berlaku sementara dan bisa kedaluwarsa
        kapan saja. Nano Tool+ tidak menyimpan berkas di servernya.
      </p>
    </main>
  );
}

function ResultSkeleton() {
  return (
    <div className="edge rounded-[1.5rem] p-4">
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
    <div className="badge-in rounded-[1.5rem] border border-red-400/20 bg-red-500/[0.06] p-4">
      <div className="flex items-start gap-2.5">
        <AlertCircle size={16} strokeWidth={1.9} className="mt-0.5 shrink-0 text-red-200/80" />
        <div className="min-w-0">
          <p className="text-[13px] leading-snug font-medium text-red-50/90">{failure.message}</p>
          {failure.hint && <p className="mt-1 text-[11.5px] leading-relaxed text-red-100/45">{failure.hint}</p>}
          {failure.code === "rate_limited" && (
            <p className="mt-1 text-[11.5px] text-red-100/45">Tunggu sebentar, lalu coba lagi.</p>
          )}
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="press inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#09090b]"
        >
          <RotateCcw size={12} strokeWidth={2.2} />
          Coba lagi
        </button>
        <button
          type="button"
          onClick={onOpen}
          className="press inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[11.5px] font-medium text-white/80"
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
  preset,
  onDownload,
  onCopy,
  onRetry,
}: {
  result: DownloadResult;
  preset: PlatformId | null;
  onDownload: (option: MediaOption) => void;
  onCopy: (value: string, message: string) => void;
  onRetry: () => void;
}) {
  const duration = formatDuration(result.durationSec);
  const mismatched = preset && result.platform && result.platform !== preset;

  return (
    <article className="edge badge-in overflow-hidden rounded-[1.5rem]">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0d0d10] sm:aspect-[16/9]">
        {result.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumbOf(result.thumbnail)} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white/15">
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
            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-2 py-1 text-[10.5px] font-medium text-white/80 backdrop-blur-md">
              <Play size={9} strokeWidth={2.4} />
              {duration}
            </span>
          )}
        </div>

        {result.options.length === 0 && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-2 py-1 text-[10.5px] font-medium text-white/75 backdrop-blur-md">
            <Sparkles size={10} strokeWidth={2} />
            Preview saja
          </span>
        )}
      </div>

      <div className="p-4">
        <h2 className="line-clamp-2 text-[15px] leading-snug font-semibold tracking-tight text-white">{result.title}</h2>
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11.5px] text-white/45">
          {result.author && <span className="truncate">{result.author}</span>}
          {result.author && <span className="text-white/20">·</span>}
          <span>{result.providerLabel}</span>
          {result.description && (
            <>
              <span className="text-white/20">·</span>
              <span className="line-clamp-1">{result.description}</span>
            </>
          )}
        </p>

        {mismatched && (
          <p className="mt-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[10.5px] text-white/45">
            Tautan ini terdeteksi sebagai {platformLabel(result.platform!)}, bukan {platformLabel(preset)}.
          </p>
        )}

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
                    "press flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition",
                    index === 0
                      ? "bg-white text-[#09090b] hover:bg-white/90"
                      : "border border-hairline bg-white/[0.03] text-white hover:border-white/20 hover:bg-white/[0.06]",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-semibold">{option.label}</span>
                    <span
                      className={cn(
                        "mt-0.5 block text-[10.5px]",
                        index === 0 ? "text-[#09090b]/60" : "text-white/35",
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
          <p className="mt-3.5 rounded-xl border border-dashed border-white/12 bg-white/[0.02] px-3 py-3 text-[11.5px] leading-relaxed text-white/45">
            Belum ada berkas yang bisa diunduh dari tautan ini. Pakai tombol di bawah untuk membuka sumbernya, atau
            aktifkan Cobalt di server untuk platform ini.
          </p>
        )}

        {result.note && <p className="mt-2.5 text-[10.5px] leading-relaxed text-white/32">{result.note}</p>}

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <a
            href={result.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="press inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white/[0.04] px-3 py-1.5 text-[11.5px] font-medium text-white/80 hover:border-white/20 hover:text-white"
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
            className="press inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white/[0.04] px-3 py-1.5 text-[11.5px] font-medium text-white/70 hover:border-white/20 hover:text-white"
          >
            <Clipboard size={12} strokeWidth={2} />
            Salin tautan
          </button>
          <button
            type="button"
            onClick={onRetry}
            aria-label="Muat ulang hasil"
            className="press flex h-7 w-7 items-center justify-center rounded-full border border-hairline text-white/45 hover:border-white/20 hover:text-white"
          >
            <RotateCcw size={12} strokeWidth={2} />
          </button>
        </div>
      </div>
    </article>
  );
}
