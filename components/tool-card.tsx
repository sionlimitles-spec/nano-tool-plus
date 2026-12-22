import Link from "next/link";
import {
  Braces,
  Binary,
  FileStack,
  Hash,
  ImageDown,
  KeyRound,
  Link2,
  Mail,
  QrCode,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";
import type { Tool } from "@/lib/site";

const ICONS: Record<string, LucideIcon> = {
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

export function ToolCard({ tool }: { tool: Tool }) {
  const active = tool.status === "active";

  const body = (
    <div
      className={`group relative flex h-full flex-col gap-3 rounded-2xl border p-4 transition duration-300 ${
        active
          ? "border-hairline-2 bg-card hover:border-white/20 hover:bg-card-2"
          : "border-hairline bg-[#121216]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
            active ? "border-white/15 bg-white text-[#0a0a0c]" : "border-hairline bg-white/[0.04] text-white/45"
          }`}
        >
          <ToolIcon slug={tool.slug} size={18} />
        </span>

        {active ? (
          <span className="rounded-full border border-white/20 bg-white/[0.08] px-2 py-0.5 text-[10.5px] font-semibold tracking-wide text-white/85">
            Aktif
          </span>
        ) : (
          <span className="rounded-full border border-hairline bg-white/[0.02] px-2 py-0.5 text-[10.5px] font-medium tracking-wide text-white/35">
            Segera hadir
          </span>
        )}
      </div>

      <div className="mt-auto">
        <h3 className={`text-[14.5px] font-semibold tracking-tight ${active ? "text-white" : "text-white/60"}`}>
          {tool.name}
        </h3>
        <p className="mt-1 text-[12px] leading-snug text-white/40">{tool.tagline}</p>
      </div>

      {active && (
        <span className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-medium text-white/70 transition group-hover:text-white">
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
    <Link href={tool.href} className="h-full">
      {body}
    </Link>
  );
}
