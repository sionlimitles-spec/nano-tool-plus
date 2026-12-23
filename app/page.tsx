import Link from "next/link";
import { ArrowRight, Download, Mail, ShieldCheck, Zap } from "lucide-react";
import { Hero } from "@/components/hero";
import { ToolCard } from "@/components/tool-card";
import { RecentTools } from "@/components/recent-tools";
import { TodayLabel } from "@/components/today-label";
import { PageControls } from "@/components/page-controls";
import { ACTIVE_TOOLS, SITE, UPCOMING_TOOLS } from "@/lib/site";

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-5 sm:px-6">
      <header className="flex items-start justify-between gap-3 pb-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-fg text-[13px] font-bold text-ink">
              N
            </span>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-fg">{SITE.name}</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-fg/[0.04] px-2.5 py-1 text-[11px] font-medium text-fg/60">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              Online
            </span>
          </div>
          <TodayLabel />
        </div>

        <div className="shrink-0">
          <PageControls />
        </div>
      </header>

      <Hero />

      <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Link
          href="/tools/downloader"
          className="press edge glow-card group col-span-2 flex flex-col justify-between overflow-hidden rounded-2xl p-3.5 hover-glow sm:col-span-1"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-fg/15 bg-fg text-ink">
            <Download size={16} strokeWidth={2} />
          </span>
          <div className="mt-4">
            <p className="text-[13px] font-semibold text-fg">All Downloader</p>
            <p className="text-[11.5px] text-fg/50">18 platform, satu kolom</p>
          </div>
        </Link>

        <Link
          href="/tools/temp-mail"
          className="press group flex flex-col justify-between rounded-2xl border border-hairline-2 bg-card p-3.5 hover:border-fg/20 hover:bg-card-2 hover-glow"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-fg/[0.05] text-fg/70">
            <Mail size={16} strokeWidth={1.9} />
          </span>
          <div className="mt-4">
            <p className="text-[13px] font-semibold text-fg">Email baru</p>
            <p className="text-[11.5px] text-fg/45">Sekali ketuk, langsung siap</p>
          </div>
        </Link>

        <Link
          href="/tools"
          className="press group flex flex-col justify-between rounded-2xl border border-hairline bg-card p-3.5 hover:border-fg/20 hover:bg-card-2 hover-glow"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-fg/[0.04] text-fg/60">
            <Zap size={16} strokeWidth={1.7} />
          </span>
          <div className="mt-4">
            <p className="text-[13px] font-semibold text-fg/90">Semua tool</p>
            <p className="text-[11.5px] text-fg/45">
              {ACTIVE_TOOLS.length + UPCOMING_TOOLS.length} alat dan rencana
            </p>
          </div>
        </Link>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-[13px] font-semibold tracking-tight text-fg/85">Terakhir dipakai</h2>
          <span className="text-[11px] text-fg/35">Disimpan di perangkat</span>
        </div>
        <RecentTools />
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-[13px] font-semibold tracking-tight text-fg/85">Rekomendasi</h2>
          <Link href="/tools" className="inline-flex items-center gap-1 text-[11.5px] text-fg/50 hover:text-fg/80">
            Semua tool
            <ArrowRight size={12} strokeWidth={2} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ACTIVE_TOOLS.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
          {UPCOMING_TOOLS.slice(0, 2).map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      <Link
        href="/info"
        className="press mt-4 flex items-center justify-between rounded-2xl border border-hairline bg-card/60 px-4 py-3 hover:border-fg/20 hover:bg-card-2 hover-glow"
      >
        <span className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-fg/[0.04] text-fg/60">
            <ShieldCheck size={16} strokeWidth={1.7} />
          </span>
          <span>
            <span className="block text-[13px] font-semibold text-fg/90">Privat</span>
            <span className="block text-[11.5px] text-fg/45">Tanpa pelacakan iklan</span>
          </span>
        </span>
        <ArrowRight size={14} strokeWidth={2} className="text-fg/35" />
      </Link>

      <footer className="mt-10 flex items-center justify-between border-t border-hairline pt-4 pb-2 text-[11px] text-fg/30">
        <span>
          {SITE.name} · v{SITE.version}
        </span>
        <Link href="/info" className="hover:text-fg/60">
          Tentang &amp; privasi
        </Link>
      </footer>
    </main>
  );
}
