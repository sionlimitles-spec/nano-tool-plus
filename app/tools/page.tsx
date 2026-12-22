import type { Metadata } from "next";
import { ToolCard } from "@/components/tool-card";
import { ACTIVE_TOOL, UPCOMING_TOOLS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Tools",
  description: "Semua alat Nano Tool+ dalam satu tempat.",
};

export default function ToolsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6">
      <header className="pb-6">
        <p className="text-[11px] font-medium tracking-[0.14em] text-white/30 uppercase">Katalog</p>
        <h1 className="mt-1.5 text-[24px] font-semibold tracking-[-0.02em] text-white">Tools</h1>
        <p className="mt-1 max-w-[52ch] text-[13px] leading-relaxed text-white/45">
          Satu alat aktif, sisanya sedang disiapkan. Semua dirancang ringan dan bisa dipakai tanpa akun.
        </p>
      </header>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
          <h2 className="text-[12.5px] font-semibold tracking-tight text-white/80">Tersedia sekarang</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="col-span-2 sm:col-span-1">
            <ToolCard tool={ACTIVE_TOOL} />
          </div>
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

      <p className="mt-8 rounded-2xl border border-hairline bg-white/[0.015] px-4 py-3.5 text-[12px] leading-relaxed text-white/35">
        Urutan rilis mengikuti yang paling sering dipakai. Kalau ada tool yang kamu butuhkan lebih dulu,
        kirim lewat formulir di halaman Info.
      </p>
    </main>
  );
}
