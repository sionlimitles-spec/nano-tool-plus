import Link from "next/link";
import {
  ArrowRight,
  Binary,
  Braces,
  Download,
  FileStack,
  Hash,
  ImageDown,
  KeyRound,
  Link2,
  Mail,
  QrCode,
  type LucideIcon,
} from "lucide-react";
import type { Tool } from "@/lib/site";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  downloader: Download,
  "temp-mail": Mail,
  "json-formatter": Braces,
  base64: Binary,
  "qr-generator": QrCode,
  "password-generator": KeyRound,
  "hash-generator": Hash,
  "image-compress": ImageDown,
  "pdf-merge": FileStack,
  "url-shortener": Link2,
};

export function ToolIcon({ slug, size = 20 }: { slug: string; size?: number }) {
  const Icon = ICONS[slug] ?? Braces;
  return <Icon size={size} strokeWidth={1.6} />;
}

export function ToolCard({ tool, compact = false }: { tool: Tool; compact?: boolean }) {
  const active = tool.status === "active";

  const body = (
    <div
      className={cn(
        "group relative flex h-full flex-col gap-3 overflow-hidden rounded-2xl border p-4",
        active
          ? "press border-hairline-2 bg-card hover-glow hover:border-fg/20 hover:bg-card-2"
          : "border-hairline bg-card/40",
        compact && "p-3.5",
      )}
    >
      {active && (
        <span
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-10 h-28 w-28 rounded-full bg-indigo-400/[0.07] opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
        />
      )}

      <div className="relative flex items-start justify-between gap-2">
        <span
          className={cn(
            "flex items-center justify-center rounded-xl border transition-colors duration-200",
            compact ? "h-8 w-8" : "h-9 w-9",
            active
              ? "border-fg/15 bg-fg text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
              : "border-hairline bg-fg/[0.03] text-fg/40",
          )}
        >
          <ToolIcon slug={tool.slug} size={compact ? 16 : 18} />
        </span>

        {active ? (
          <span className="shrink-0 rounded-full border border-fg/20 bg-fg/[0.08] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-fg/85">
            {tool.badge ?? "Aktif"}
          </span>
        ) : (
          <span className="shrink-0 rounded-full border border-hairline bg-fg/[0.02] px-2 py-0.5 text-[10px] font-medium tracking-wide text-fg/35">
            Segera
          </span>
        )}
      </div>

      <div className="relative mt-auto">
        <h3
          className={cn(
            "font-semibold tracking-tight",
            compact ? "text-[13px]" : "text-[14.5px]",
            active ? "text-fg" : "text-fg/55",
          )}
        >
          {tool.name}
        </h3>
        <p
          className={cn(
            "mt-1 leading-snug",
            compact ? "text-[11px]" : "text-[12px]",
            active ? "text-fg/50" : "text-fg/30",
          )}
        >
          {tool.tagline}
        </p>
      </div>

      {active && (
        <span className="relative mt-0.5 inline-flex items-center gap-1 text-[11.5px] font-medium text-fg/65 transition-colors duration-200 group-hover:text-fg">
          Buka
          <ArrowRight
            size={13}
            strokeWidth={2}
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </span>
      )}
    </div>
  );

  if (!active || !tool.href) {
    return <div className="h-full cursor-not-allowed opacity-80">{body}</div>;
  }

  return (
    <Link href={tool.href} className="h-full" title={tool.description}>
      {body}
    </Link>
  );
}
