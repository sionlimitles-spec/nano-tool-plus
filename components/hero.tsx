"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";

/**
 * Video hero. Saat `prefers-reduced-motion` aktif, video diganti poster statis
 * supaya tidak ada gerakan yang tidak diminta.
 */
export function Hero() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return (
    <section className="relative overflow-hidden rounded-[1.75rem] border border-hairline bg-card">
      <div className="relative aspect-[16/10] w-full sm:aspect-[16/9] md:aspect-[21/9]">
        {reduced ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/banner-poster.jpg"
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <video
            className="absolute inset-0 h-full w-full object-cover"
            src="/banner.mp4"
            poster="/banner-poster.jpg"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            aria-hidden
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0c] via-[#0a0a0c]/45 to-[#0a0a0c]/5" />
        <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_120%,rgba(10,10,12,0.95),transparent_60%)]" />

        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium tracking-wide text-white/70 backdrop-blur-md">
            <Sparkles size={12} strokeWidth={1.75} />
            Temp Mail sudah aktif
          </span>

          <h1 className="mt-3 max-w-[22ch] text-[26px] leading-[1.12] font-semibold tracking-[-0.02em] text-white text-balance sm:text-[34px]">
            Alat kecil, hasil cepat.
          </h1>
          <p className="mt-2 max-w-[46ch] text-[13px] leading-relaxed text-white/60 sm:text-[14px]">
            Email sementara, tanpa daftar, tanpa iklan. Semua berjalan di browser kamu.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Link
              href="/tools/temp-mail"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0a0a0c] transition hover:bg-white/90 active:scale-[0.98]"
            >
              Buka Temp Mail
              <ArrowUpRight size={15} strokeWidth={2.25} />
            </Link>
            <Link
              href="/tools"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-[13px] font-medium text-white/85 backdrop-blur-md transition hover:bg-white/[0.1]"
            >
              Lihat semua tool
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
