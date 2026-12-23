"use client";

import { useEffect } from "react";
import { SoundToggle } from "@/components/sound-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { unlockAudio } from "@/lib/sound";

/** Kontrol global di header tiap halaman: tema gelap/terang dan mute suara. */
export function PageControls() {
  return (
    <div className="flex items-center gap-1.5">
      <ThemeToggle />
      <SoundToggle />
    </div>
  );
}

/** Membuka AudioContext pada interaksi pertama supaya suara tidak diblokir browser. */
export function SoundBoot() {
  useEffect(() => {
    const unlock = () => {
      unlockAudio();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);
  return null;
}
