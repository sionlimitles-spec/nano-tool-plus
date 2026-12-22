import Link from "next/link";
import { ArrowRight, Mail, ShieldCheck, Zap } from "lucide-react";
import { Hero } from "@/components/hero";
import { ToolCard } from "@/components/tool-card";
import { RecentTools } from "@/components/recent-tools";
import { TodayLabel } from "@/components/today-label";
import { ACTIVE_TOOL, SITE, UPCOMING_TOOLS } from "@/lib/site";

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-5 sm:px-6">
      <header className="flex items-start justify-between gap-4 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[13px] font-bold text-[#0a0a0c]">
              N
            </span>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-white">{SITE.name}</h2>
          </div>
          <TodayLabel />
        </div>

        <span className="mt-0.5 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-white/55">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300/70" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-300" />
          </span>
          Online
        </span>
      </header>

      <Hero />

      <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Link
          href="/tools/temp-mail"
          className="group flex flex-col justify-between rounded-2xl border border-hairline-2 bg-card p-3.5 transition hover:border-white/20 hover:bg-card-2"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white text-[#0a0a0c]">
            <Mail size={16} strokeWidth={1.9} />
          </span>
          <div className="mt-4">
            <p className="text-[13px] font-semibold text-white">Email baru</p>
            <p className="text-[11.5px] text-white/40">Sekali ketuk, langsung siap</p>
          </div>
        </Link>

        <Link
          href="/tools"
          className="group flex flex-col justify-between rounded-2xl border border-hairline bg-card p-3.5 transition hover:border-white/15 hover:bg-card-2"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-white/[0.04] text-white/60">
            <Zap size={16} strokeWidth={1.7} />
          </span>
          <div className="mt-4">
            <p className="text-[13px] font-semibold text-white/85">Semua tool</p>
            <p className="text-[11.5px] text-white/40">{UPCOMING_TOOLS.length + 1} alat tersedia</p>
          </div>
        </Link>

        <Link
          href="/info"
          className="col-span-2 flex items-center justify-between rounded-2xl border border-hairline bg-card p-3.5 transition hover:border-white/15 hover:bg-card-2 sm:col-span-1 sm:flex-col sm:items-start sm:justify-between"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-white/[0.04] text-white/60">
            <ShieldCheck size={16} strokeWidth={1.7} />
          </span>
          <div className="text-right sm:mt-4 sm:text-left">
            <p className="text-[13px] font-semibold text-white/85">Privat</p>
            <p className="text-[11.5px] text-white/40">Tanpa pelacakan iklan</p>
          </div>
        </Link>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-[13px] font-semibold tracking-tight text-white/80">Terakhir dipakai</h2>
          <span className="text-[11px] text-white/30">Disimpan di perangkat</span>
        </div>
        <RecentTools />
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-[13px] font-semibold tracking-tight text-white/80">Rekomendasi</h2>
          <Link href="/tools" className="inline-flex items-center gap-1 text-[11.5px] text-white/45 hover:text-white/70">
            Semua tool
            <ArrowRight size={12} strokeWidth={2} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <ToolCard tool={ACTIVE_TOOL} />
          {UPCOMING_TOOLS.slice(0, 3).map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      <footer className="mt-10 flex items-center justify-between border-t border-hairline pt-4 pb-2 text-[11px] text-white/25">
        <span>
          {SITE.name} · v{SITE.version}
        </span>
        <Link href="/info" className="hover:text-white/50">
          Tentang &amp; privasi
        </Link>
      </footer>
    </main>
  );
}
