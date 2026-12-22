"use client";

import { useEffect, useState } from "react";

/** Tanggal hari ini dihitung di klien agar tidak salah zona waktu saat prerender. */
export function TodayLabel() {
  const [label, setLabel] = useState("");

  useEffect(() => {
    setLabel(
      new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date()),
    );
  }, []);

  return (
    <p className="text-[12px] text-white/40" suppressHydrationWarning>
      {label || "\u00a0"}
    </p>
  );
}
