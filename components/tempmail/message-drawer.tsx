"use client";

import { useEffect, useMemo } from "react";
import { ArrowUpRight, Copy, KeyRound, Loader2, Paperclip, Trash2, X } from "lucide-react";
import type { MessageDetail, MessageSummary } from "@/lib/tempmail/client";
import { extractOtp } from "@/lib/otp";
import { copyText, formatBytes, formatRelative, formatTime } from "@/lib/utils";
import { toast } from "@/components/toast";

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
function buildDocument(parts: string[]): string {
  const csp =
    "default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; font-src data: https:; media-src https:;";
  return [
    "<!doctype html><html><head><meta charset=\"utf-8\">",
    "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">",
    `<meta http-equiv="Content-Security-Policy" content="${csp}">`,
    "<base target=\"_blank\">",
    "<style>",
    "html{color-scheme:dark}",
    "body{margin:0;padding:18px;font:14px/1.65 ui-sans-serif,system-ui,-apple-system,sans-serif;color:#e6e6ea;background:#0f0f12;word-break:break-word}",
    "img{max-width:100%;height:auto;border-radius:6px}",
    "a{color:#9ecbff}table{max-width:100%;border-collapse:collapse}td,th{padding:2px 6px}",
    "blockquote{margin:0;padding-left:12px;border-left:2px solid #2a2a31;color:#9a9aa3}",
    "hr{border:0;border-top:1px solid #26262c;margin:16px 0}",
    "pre{white-space:pre-wrap}",
    "</style></head><body>",
    parts.join(""),
    "</body></html>",
  ].join("");
}

export function MessageDrawer({ summary, detail, loading, error, deleting, onClose, onDelete }: Props) {
  const otp = useMemo(() => {
    if (!detail) return null;
    return extractOtp(`${detail.subject}\n${detail.text}`) ?? extractOtp(detail.html.join(" "));
  }, [detail]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const documentHtml = useMemo(() => {
    if (!detail) return "";
    const html = detail.html.filter(Boolean);
    if (html.length > 0) return buildDocument(html);
    return buildDocument([
      `<pre style="white-space:pre-wrap;font:inherit;margin:0">${escapeHtml(detail.text || "Pesan kosong.")}</pre>`,
    ]);
  }, [detail]);

  const sender = summary.from.name || summary.from.address;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Tutup"
        onClick={onClose}
        className="absolute inset-0 bg-black/65 backdrop-blur-[2px] animate-[ntp-fade-in_180ms_ease-out]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={summary.subject}
        className="relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[1.75rem] border border-hairline-2 bg-[#101014] shadow-[0_-20px_60px_rgba(0,0,0,0.7)] animate-[ntp-sheet-in_320ms_cubic-bezier(0.22,1,0.36,1)] sm:max-h-[85dvh] sm:max-w-2xl sm:rounded-[1.5rem]"
      >
        <div className="flex items-start gap-3 border-b border-hairline px-4 py-3.5 sm:px-5">
          <div className="min-w-0 flex-1">
            <h2 className="text-[14.5px] leading-snug font-semibold tracking-tight text-white">
              {summary.subject || "(tanpa subjek)"}
            </h2>
            <p className="mt-1 truncate text-[11.5px] text-white/45">
              <span className="text-white/65">{sender}</span>
              {summary.from.address && summary.from.name ? ` · ${summary.from.address}` : ""}
            </p>
            <p className="mt-0.5 text-[11px] text-white/28">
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
            onClick={onClose}
            aria-label="Tutup pesan"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline bg-white/[0.04] text-white/60 transition hover:bg-white/[0.08] hover:text-white"
          >
            <X size={15} strokeWidth={2} />
          </button>
        </div>

        {otp && (
          <div className="flex items-center gap-2.5 border-b border-hairline bg-white/[0.03] px-4 py-2.5 sm:px-5">
            <KeyRound size={14} strokeWidth={1.9} className="text-white/50" />
            <span className="text-[11.5px] text-white/45">Kode terdeteksi</span>
            <span className="font-mono text-[15px] font-semibold tracking-[0.18em] text-white">{otp}</span>
            <button
              type="button"
              onClick={async () => {
                const ok = await copyText(otp);
                toast(ok ? "Kode disalin." : "Gagal menyalin kode.", ok ? "success" : "error");
              }}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#0a0a0c] transition hover:bg-white/90"
            >
              <Copy size={12} strokeWidth={2.25} />
              Salin kode
            </button>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-hidden">
          {loading ? (
            <div className="flex h-[46dvh] items-center justify-center gap-2 text-[12.5px] text-white/40">
              <Loader2 size={15} className="animate-spin" />
              Memuat pesan
            </div>
          ) : error ? (
            <div className="flex h-[40dvh] flex-col items-center justify-center gap-2 px-6 text-center">
              <p className="text-[12.5px] text-red-300/80">{error}</p>
            </div>
          ) : (
            <iframe
              title="Isi pesan"
              sandbox=""
              srcDoc={documentHtml}
              className="h-[46dvh] w-full border-0 bg-[#0f0f12] sm:h-[52dvh]"
            />
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-hairline px-4 py-3 sm:px-5">
          <span className="text-[11px] text-white/25">HTML diisolasi di sandbox</span>
          <div className="flex items-center gap-2">
            {detail?.downloadUrl && (
              <a
                href={detail.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[11.5px] text-white/70 transition hover:bg-white/[0.08]"
              >
                <ArrowUpRight size={12} strokeWidth={2} />
                Unduh .eml
              </a>
            )}
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-400/20 bg-red-400/[0.07] px-3 py-1.5 text-[11.5px] font-medium text-red-200/85 transition hover:bg-red-400/[0.12] disabled:opacity-50"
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
