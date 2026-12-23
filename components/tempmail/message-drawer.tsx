"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Copy, KeyRound, Loader2, Paperclip, Trash2, X } from "lucide-react";
import type { MessageDetail, MessageSummary } from "@/lib/tempmail/client";
import { extractOtp } from "@/lib/otp";
import { copyText, formatBytes, formatRelative, formatTime } from "@/lib/utils";
import { toast } from "@/components/toast";
import { useTheme } from "@/components/theme-provider";
import { play } from "@/lib/sound";

type Props = {
  summary: MessageSummary;
  detail: MessageDetail | null;
  loading: boolean;
  error: string | null;
  deleting: boolean;
  onClose: () => void;
  onDelete: () => void;
};

/** HTML email dirender di iframe tanpa izin skrip, dengan CSP yang memblokir sisanya. */
function buildDocument(parts: string[], light: boolean): string {
  const csp =
    "default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; font-src data: https:; media-src https:;";
  return [
    "<!doctype html><html><head><meta charset=\"utf-8\">",
    "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">",
    `<meta http-equiv="Content-Security-Policy" content="${csp}">`,
    "<base target=\"_blank\">",
    "<style>",
    `html{color-scheme:${light ? "light" : "dark"}}`,
    `body{margin:0;padding:18px;font:14px/1.65 ui-sans-serif,system-ui,-apple-system,sans-serif;color:${
      light ? "#1b1b22" : "#e6e6ea"
    };background:${light ? "#fffdf9" : "#0f0f12"};word-break:break-word}`,
    "img{max-width:100%;height:auto;border-radius:6px}",
    `a{color:${light ? "#1d4ed8" : "#9ecbff"}}table{max-width:100%;border-collapse:collapse}td,th{padding:2px 6px}`,
    `blockquote{margin:0;padding-left:12px;border-left:2px solid ${
      light ? "#e2ddd2" : "#2a2a31"
    };color:${light ? "#6b6b76" : "#9a9aa3"}}`,
    `hr{border:0;border-top:1px solid ${light ? "#e8e2d7" : "#26262c"};margin:16px 0}`,
    "pre{white-space:pre-wrap}",
    "</style></head><body>",
    parts.join(""),
    "</body></html>",
  ].join("");
}

export function MessageDrawer({ summary, detail, loading, error, deleting, onClose, onDelete }: Props) {
  const { theme } = useTheme();
  const light = theme === "light";
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<number | null>(null);

  const otp = useMemo(() => {
    if (!detail) return null;
    return extractOtp(`${detail.subject}\n${detail.text}`) ?? extractOtp(detail.html.join(" "));
  }, [detail]);

  const requestClose = useCallback(() => {
    if (closing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onClose();
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      onClose();
    }, 180);
  }, [closing, onClose]);

  useEffect(() => {
    return () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (closing) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [closing, requestClose]);

  const documentHtml = useMemo(() => {
    if (!detail) return "";
    const html = detail.html.filter(Boolean);
    if (html.length > 0) return buildDocument(html, light);
    return buildDocument(
      [
        `<pre style="white-space:pre-wrap;font:inherit;margin:0">${escapeHtml(detail.text || "Pesan kosong.")}</pre>`,
      ],
      light,
    );
  }, [detail, light]);

  const sender = summary.from.name || summary.from.address;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Tutup"
        onClick={requestClose}
        className={`absolute inset-0 bg-black/60 backdrop-blur-[2px] ${
          closing
            ? "animate-[ntp-fade-out_180ms_ease-in_forwards]"
            : "animate-[ntp-fade-in_180ms_ease-out]"
        }`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={summary.subject}
        className={`relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[1.75rem] border border-hairline-2 bg-card shadow-[0_-20px_60px_rgba(0,0,0,0.55)] sm:max-h-[85dvh] sm:max-w-2xl sm:rounded-[1.5rem] ${
          closing
            ? "animate-[ntp-sheet-out_180ms_cubic-bezier(0.4,0,1,1)_forwards]"
            : "animate-[ntp-sheet-in_300ms_cubic-bezier(0.23,1,0.32,1)]"
        }`}
      >
        <div className="flex items-start gap-3 border-b border-hairline px-4 py-3.5 sm:px-5">
          <div className="min-w-0 flex-1">
            <h2 className="text-[14.5px] leading-snug font-semibold tracking-tight text-fg">
              {summary.subject || "(tanpa subjek)"}
            </h2>
            <p className="mt-1 truncate text-[11.5px] text-fg/50">
              <span className="text-fg/70">{sender}</span>
              {summary.from.address && summary.from.name ? ` · ${summary.from.address}` : ""}
            </p>
            <p className="mt-0.5 text-[11px] text-fg/35">
              {formatTime(summary.createdAt)} · {formatRelative(summary.createdAt)}
              {summary.size ? ` · ${formatBytes(summary.size)}` : ""}
              {summary.hasAttachments ? (
                <span className="ml-1.5 inline-flex items-center gap-1 align-middle">
                  <Paperclip size={10} strokeWidth={2} />
                  lampiran
                </span>
              ) : null}
            </p>
          </div>

          <button
            type="button"
            onClick={requestClose}
            aria-label="Tutup pesan"
            className="press flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline bg-fg/[0.04] text-fg/60 hover:bg-fg/[0.08] hover:text-fg"
          >
            <X size={15} strokeWidth={2} />
          </button>
        </div>

        {otp && (
          <div className="flex items-center gap-2.5 border-b border-hairline bg-fg/[0.03] px-4 py-2.5 sm:px-5">
            <KeyRound size={14} strokeWidth={1.9} className="text-fg/50" />
            <span className="text-[11.5px] text-fg/50">Kode terdeteksi</span>
            <span className="font-mono text-[15px] font-semibold tracking-[0.18em] text-fg">{otp}</span>
            <button
              type="button"
              onClick={async () => {
                play("click");
                const ok = await copyText(otp);
                if (ok) play("success");
                toast(ok ? "Kode disalin." : "Gagal menyalin kode.", ok ? "success" : "error");
              }}
              className="press ml-auto inline-flex items-center gap-1.5 rounded-full bg-fg px-3 py-1.5 text-[11.5px] font-semibold text-ink hover:bg-fg/90"
            >
              <Copy size={12} strokeWidth={2.25} />
              Salin kode
            </button>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-hidden">
          {loading ? (
            <div className="flex h-[46dvh] items-center justify-center gap-2 text-[12.5px] text-fg/45">
              <Loader2 size={15} className="animate-spin" />
              Memuat pesan
            </div>
          ) : error ? (
            <div className="flex h-[40dvh] flex-col items-center justify-center gap-2 px-6 text-center">
              <p className="text-[12.5px] text-danger">{error}</p>
            </div>
          ) : (
            <iframe
              title="Isi pesan"
              sandbox=""
              srcDoc={documentHtml}
              className="h-[46dvh] w-full border-0 bg-field sm:h-[52dvh]"
            />
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-hairline px-4 py-3 sm:px-5">
          <span className="text-[11px] text-fg/30">HTML diisolasi di sandbox</span>
          <div className="flex items-center gap-2">
            {detail?.downloadUrl && (
              <a
                href={detail.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="press inline-flex items-center gap-1.5 rounded-full border border-hairline-2 bg-fg/[0.04] px-3 py-1.5 text-[11.5px] text-fg/75 hover:bg-fg/[0.08]"
              >
                <ArrowUpRight size={12} strokeWidth={2} />
                Unduh .eml
              </a>
            )}
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting}
              className="press inline-flex items-center gap-1.5 rounded-full border border-red-400/25 bg-red-400/[0.08] px-3 py-1.5 text-[11.5px] font-medium text-danger hover:bg-red-400/[0.14] disabled:opacity-50"
            >
              {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} strokeWidth={2} />}
              Hapus
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
