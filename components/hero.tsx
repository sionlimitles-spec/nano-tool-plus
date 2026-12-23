"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Download, Mail, Sparkles } from "lucide-react";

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
    <section className="edge hover-glow relative overflow-hidden rounded-[1.75rem]">
      <div className="relative flex min-h-[330px] w-full flex-col justify-end">
        <div className="absolute inset-0" aria-hidden>
          {reduced ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/banner-poster.jpg" alt="" className="h-full w-full object-cover" />
          ) : (
            <video
              className="h-full w-full object-cover"
              src="/banner.mp4"
              poster="/banner-poster.jpg"
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
            />
          )}
        </div>

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/55 to-[#09090b]/5" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_125%,rgba(9,9,11,0.96),transparent_58%)]" />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_60%_at_85%_0%,rgba(129,140,248,0.13),transparent_60%)]"
        />

        <div className="relative p-5 sm:p-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-1 text-[11px] font-medium tracking-wide text-white/75 backdrop-blur-md">
            <Sparkles size={12} strokeWidth={1.75} />
            Media Downloader sudah aktif
          </span>

          <h1 className="mt-3 max-w-[24ch] text-[26px] leading-[1.12] font-semibold tracking-[-0.02em] text-white text-balance sm:text-[34px]">
            Alat kecil, hasil cepat.
          </h1>
          <p className="mt-2 max-w-[46ch] text-[13px] leading-relaxed text-white/60 sm:text-[14px]">
            Email sementara dan unduhan media lintas platform. Tanpa daftar, tanpa iklan, semua berjalan di
            browser kamu.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Link
              href="/tools/downloader"
              className="press inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[13px] font-semibold text-[#09090b] hover:bg-white/90"
            >
              <Download size={14} strokeWidth={2.4} />
              Unduh media
              <ArrowUpRight size={14} strokeWidth={2.4} />
            </Link>
            <Link
              href="/tools/temp-mail"
              className="press inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2.5 text-[13px] font-medium text-white/85 backdrop-blur-md hover:bg-white/[0.11]"
            >
              <Mail size={14} strokeWidth={2} />
              Temp Mail
            </Link>
            <Link
              href="/tools"
              className="press inline-flex items-center gap-1.5 rounded-full px-2 py-2.5 text-[12.5px] font-medium text-white/50 hover:text-white/85"
            >
              Semua tool
              <ArrowUpRight size={13} strokeWidth={2} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
