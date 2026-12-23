"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { play } from "@/lib/sound";

/** Titik-titik yang menyebar lembut di dalam thumb saat tema diganti. */
const PARTICLES: Array<{ px: number; py: number; delay: number; size: number }> = [
  { px: -11, py: -7, delay: 0, size: 3 },
  { px: 10, py: -9, delay: 20, size: 2.5 },
  { px: -8, py: 8, delay: 35, size: 2.5 },
  { px: 9, py: 9, delay: 10, size: 3 },
  { px: 0, py: -12, delay: 45, size: 2 },
  { px: -13, py: 1, delay: 25, size: 2 },
  { px: 13, py: 0, delay: 50, size: 2 },
];

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const [burst, setBurst] = useState(0);
  const light = theme === "light";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={light}
      aria-label={light ? "Aktifkan mode gelap" : "Aktifkan mode terang"}
      title={light ? "Mode terang aktif — ganti ke gelap" : "Mode gelap aktif — ganti ke terang"}
      data-mode={theme}
      onClick={() => {
        setBurst((value) => value + 1);
        toggleTheme();
        play("toggle");
      }}
      className="theme-toggle press relative h-[32px] w-[62px] shrink-0 rounded-2xl"
    >
      <span
        aria-hidden
        className="theme-track absolute inset-0 rounded-2xl border transition-colors duration-300"
      />

      {/* Petunjuk tujuan di sisi track: bulan di kiri, matahari di kanan. */}
      <Moon
        aria-hidden
        size={11}
        strokeWidth={2}
        className={`pointer-events-none absolute top-1/2 left-[8px] -translate-y-1/2 transition-opacity duration-300 ${
          light ? "text-fg/45 opacity-100" : "opacity-0"
        }`}
      />
      <Sun
        aria-hidden
        size={12}
        strokeWidth={2}
        className={`pointer-events-none absolute top-1/2 right-[8px] -translate-y-1/2 transition-opacity duration-300 ${
          light ? "opacity-0" : "text-fg/50 opacity-100"
        }`}
      />

      <span
        aria-hidden
        className="theme-thumb absolute top-[4px] left-[4px] z-10 flex h-[24px] w-[26px] items-center justify-center overflow-hidden rounded-xl"
      >
        {burst > 0 &&
          PARTICLES.map((particle, index) => (
            <span
              key={`${burst}-${index}`}
              className={`theme-particle pointer-events-none absolute top-1/2 left-1/2 rounded-full ${
                light ? "bg-amber-400" : "bg-indigo-300"
              }`}
              style={
                {
                  width: particle.size,
                  height: particle.size,
                  marginLeft: -particle.size / 2,
                  marginTop: -particle.size / 2,
                  "--px": `${light ? particle.px : -particle.px}px`,
                  "--py": `${particle.py}px`,
                  "--pd": `${particle.delay}ms`,
                } as React.CSSProperties
              }
            />
          ))}

        <Moon
          aria-hidden
          size={13}
          strokeWidth={2.1}
          className={`absolute text-indigo-200 transition-all duration-300 ${
            light ? "scale-[0.6] -rotate-45 opacity-0" : "scale-100 rotate-0 opacity-100"
          }`}
        />
        <Sun
          aria-hidden
          size={14}
          strokeWidth={2.1}
          className={`absolute text-amber-600 transition-all duration-300 ${
            light ? "scale-100 rotate-0 opacity-100" : "scale-[0.6] rotate-45 opacity-0"
          }`}
        />
      </span>
    </button>
  );
}
