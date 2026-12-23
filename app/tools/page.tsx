import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { ToolCard } from "@/components/tool-card";
import { PageControls } from "@/components/page-controls";
import { ACTIVE_TOOLS, UPCOMING_TOOLS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Tools",
  description: "Semua alat Nano Tool+ dalam satu tempat, termasuk All Downloader untuk 18 platform.",
};

export default function ToolsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6">
      <header className="flex items-start justify-between gap-3 pb-6">
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-[0.14em] text-fg/35 uppercase">Katalog</p>
          <h1 className="mt-1.5 text-[24px] font-semibold tracking-[-0.02em] text-fg">Tools</h1>
          <p className="mt-1 max-w-[52ch] text-[13px] leading-relaxed text-fg/50">
            Dua alat aktif: Temp Mail dan All Downloader untuk 18 platform. Semua ringan, tanpa akun, dan
            berjalan di perangkatmu.
          </p>
        </div>
        <div className="shrink-0">
          <PageControls />
        </div>
      </header>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(110,231,183,0.6)]" />
          <h2 className="text-[12.5px] font-semibold tracking-tight text-fg/85">Tersedia sekarang</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {ACTIVE_TOOLS.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-fg/30" />
            <h2 className="text-[12.5px] font-semibold tracking-tight text-fg/85">Segera hadir</h2>
          </div>
          <span className="text-[11px] text-fg/35">{UPCOMING_TOOLS.length} tool</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {UPCOMING_TOOLS.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      <p className="mt-8 flex items-start gap-2 rounded-2xl border border-hairline bg-fg/[0.015] px-4 py-3.5 text-[12px] leading-relaxed text-fg/40">
        <Sparkles size={13} strokeWidth={1.8} className="mt-0.5 shrink-0 text-fg/35" />
        <span>
          Urutan rilis mengikuti yang paling sering dipakai. Kalau ada tool yang kamu butuhkan lebih dulu, kirim
          lewat formulir di halaman Info.
        </span>
      </p>
    </main>
  );
}
