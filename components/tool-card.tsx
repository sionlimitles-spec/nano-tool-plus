import Link from "next/link";
import {
  ArrowRight,
  Binary,
  BookHeart,
  Braces,
  Camera,
  CirclePlay,
  Disc3,
  Download,
  Feather,
  FileStack,
  HardDriveDownload,
  Hash,
  ImageDown,
  KeyRound,
  Link2,
  Mail,
  Music,
  Pin,
  QrCode,
  Radio,
  Rss,
  ThumbsUp,
  Tv,
  type LucideIcon,
} from "lucide-react";
import type { Tool } from "@/lib/site";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  // Tool aktif
  downloader: Download,
  "temp-mail": Mail,
  // Preset downloader
  tiktok: Music,
  instagram: Camera,
  youtube: CirclePlay,
  spotify: Disc3,
  douyin: Music,
  pinterest: Pin,
  // Platform lain
  twitter: Feather,
  bilibili: Tv,
  rednote: BookHeart,
  threads: Link2,
  applemusic: Music,
  facebook: ThumbsUp,
  bandcamp: Radio,
  pixiv: ImageDown,
  reddit: Link2,
  terabox: HardDriveDownload,
  soundcloud: Link2,
  weibo: Rss,
  // Segera hadir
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
        "group relative flex h-full flex-col gap-3 overflow-hidden rounded-2xl border p-4 transition duration-300",
        active
          ? "border-hairline-2 bg-card press hover-glow hover:border-white/20 hover:bg-card-2"
          : "border-hairline bg-[#101014]",
        compact && "p-3.5",
      )}
    >
      {active && (
        <span
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-10 h-28 w-28 rounded-full bg-indigo-400/[0.07] blur-2xl transition-opacity duration-300 group-hover:bg-indigo-300/10"
        />
      )}

      <div className="relative flex items-start justify-between gap-2">
        <span
          className={cn(
            "flex items-center justify-center rounded-xl border transition",
            compact ? "h-8 w-8" : "h-9 w-9",
            active
              ? "border-white/15 bg-white text-[#09090b] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
              : "border-hairline bg-white/[0.03] text-white/40",
          )}
        >
          <ToolIcon slug={tool.slug} size={compact ? 16 : 18} />
        </span>

        {active ? (
          <span className="shrink-0 rounded-full border border-white/20 bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white/85">
            {tool.badge ?? "Aktif"}
          </span>
        ) : (
          <span className="shrink-0 rounded-full border border-hairline bg-white/[0.02] px-2 py-0.5 text-[10px] font-medium tracking-wide text-white/30">
            Segera
          </span>
        )}
      </div>

      <div className="relative mt-auto">
        <h3
          className={cn(
            "font-semibold tracking-tight",
            compact ? "text-[13px]" : "text-[14.5px]",
            active ? "text-white" : "text-white/55",
          )}
        >
          {tool.name}
        </h3>
        <p
          className={cn(
            "mt-1 leading-snug",
            compact ? "text-[11px]" : "text-[12px]",
            active ? "text-white/40" : "text-white/28",
          )}
        >
          {tool.tagline}
        </p>
      </div>

      {active && (
        <span className="relative mt-0.5 inline-flex items-center gap-1 text-[11.5px] font-medium text-white/65 transition group-hover:text-white">
          Buka
          <ArrowRight size={13} strokeWidth={2} className="transition group-hover:translate-x-0.5" />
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
