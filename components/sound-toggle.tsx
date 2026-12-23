"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { isMuted, play, setMuted, subscribeSound, unlockAudio } from "@/lib/sound";

export function SoundToggle() {
  const muted = useSyncExternalStore(subscribeSound, isMuted, () => false);

  return (
    <button
      type="button"
      aria-pressed={!muted}
      aria-label={muted ? "Nyalakan efek suara" : "Matikan efek suara"}
      title={muted ? "Efek suara mati" : "Efek suara nyala"}
      onClick={() => {
        unlockAudio();
        const next = !muted;
        setMuted(next);
        if (!next) play("click");
      }}
      className="press flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-hairline bg-fg/[0.035] text-fg/65 hover:border-fg/20 hover:bg-fg/[0.07] hover:text-fg"
    >
      {muted ? <VolumeX size={15} strokeWidth={1.9} /> : <Volume2 size={15} strokeWidth={1.9} />}
    </button>
  );
}
