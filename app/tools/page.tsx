import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Download, Sparkles } from "lucide-react";
import { ToolCard } from "@/components/tool-card";
import { PlatformIcon } from "@/components/downloader/platform-icon";
import { ACTIVE_TOOLS, DOWNLOADER_TOOLS, UPCOMING_TOOLS } from "@/lib/site";
import { PLATFORMS, PRESET_PLATFORMS } from "@/lib/downloader/platforms";

export const metadata: Metadata = {
  title: "Tools",
  description: "Semua alat Nano Tool+ dalam satu tempat, termasuk Media Downloader untuk 18 platform.",
};

export default function ToolsPage() {
  const otherPlatforms = PLATFORMS.filter((platform) => !platform.preset);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6">
      <header className="pb-6">
        <p className="text-[11px] font-medium tracking-[0.14em] text-white/30 uppercase">Katalog</p>
        <h1 className="mt-1.5 text-[24px] font-semibold tracking-[-0.02em] text-white">Tools</h1>
        <p className="mt-1 max-w-[52ch] text-[13px] leading-relaxed text-white/45">
          Dua alat aktif plus Media Downloader untuk 18 platform. Semua ringan, tanpa akun, dan berjalan di
          perangkatmu.
        </p>
      </header>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.6)]" />
          <h2 className="text-[12.5px] font-semibold tracking-tight text-white/80">Tersedia sekarang</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {ACTIVE_TOOLS.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-md border border-white/12 bg-white/[0.05]">
              <Download size={11} strokeWidth={2} className="text-white/70" />
            </span>
            <h2 className="text-[12.5px] font-semibold tracking-tight text-white/80">Downloader per platform</h2>
          </div>
          <Link
            href="/tools/downloader"
            className="press inline-flex items-center gap-1 text-[11px] font-medium text-white/40 hover:text-white/80"
          >
            Semua platform
            <ArrowUpRight size={11} strokeWidth={2} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {DOWNLOADER_TOOLS.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} compact />
          ))}
        </div>

        <div className="mt-3 rounded-2xl border border-hairline bg-white/[0.015] p-3.5">
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <p className="text-[10.5px] font-medium tracking-[0.12em] text-white/30 uppercase">
              Platform lain
            </p>
            <span className="text-[10.5px] text-white/25">{otherPlatforms.length} lagi</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {otherPlatforms.map((platform) => (
              <span
                key={platform.id}
                title={platform.note}
                className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-white/55"
              >
                <PlatformIcon platform={platform.id} size={11} className="text-white/40" />
                {platform.label}
              </span>
            ))}
          </div>
          <p className="mt-2.5 text-[10.5px] leading-relaxed text-white/28">
            Semua platform di atas sudah dikenali otomatis di kolom tautan. Halaman khusus tersedia untuk{" "}
            {PRESET_PLATFORMS.length} platform terpopuler.
          </p>
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
            <h2 className="text-[12.5px] font-semibold tracking-tight text-white/80">Segera hadir</h2>
          </div>
          <span className="text-[11px] text-white/30">{UPCOMING_TOOLS.length} tool</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {UPCOMING_TOOLS.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      <p className="mt-8 flex items-start gap-2 rounded-2xl border border-hairline bg-white/[0.015] px-4 py-3.5 text-[12px] leading-relaxed text-white/35">
        <Sparkles size={13} strokeWidth={1.8} className="mt-0.5 shrink-0 text-white/30" />
        <span>
          Urutan rilis mengikuti yang paling sering dipakai. Kalau ada tool yang kamu butuhkan lebih dulu, kirim
          lewat formulir di halaman Info.
        </span>
      </p>

    </main>
  );
}
