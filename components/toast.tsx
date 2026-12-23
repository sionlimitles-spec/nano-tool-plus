"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, AlertCircle, Info as InfoIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; message: string; kind: ToastKind };

let counter = 0;
const listeners = new Set<(item: ToastItem) => void>();

export function toast(message: string, kind: ToastKind = "success") {
  const item: ToastItem = { id: ++counter, message, kind };
  listeners.forEach((listener) => listener(item));
}

const ICONS = {
  success: Check,
  error: AlertCircle,
  info: InfoIcon,
} as const;

/** Warna aksen per jenis pesan, tanpa mengubah kontras teks. */
const ACCENT = {
  success: "text-emerald-200/90",
  error: "text-red-200/90",
  info: "text-white/80",
} as const;

const ICON_BG = {
  success: "bg-emerald-400/12 border-emerald-300/20",
  error: "bg-red-400/12 border-red-300/20",
  info: "bg-white/[0.07] border-white/12",
} as const;

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((item: ToastItem) => {
    setItems((current) => [...current.slice(-1), item]);
    window.setTimeout(() => {
      setItems((current) => current.filter((entry) => entry.id !== item.id));
    }, 2600);
  }, []);

  useEffect(() => {
    listeners.add(push);
    return () => {
      listeners.delete(push);
    };
  }, [push]);

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-28 z-[60] flex flex-col items-center gap-2 px-4"
    >
      {items.map((item) => {
        const Icon = ICONS[item.kind];
        return (
          <div
            key={item.id}
            className={cn(
              "flex max-w-sm items-center gap-2.5 rounded-2xl border border-white/10 px-3 py-2.5 text-[12.5px] text-white/90",
              "bg-[#17171c]/92 shadow-[0_18px_44px_-16px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl",
              "animate-[ntp-toast-in_240ms_cubic-bezier(0.34,1.56,0.64,1)]",
            )}
          >
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                ICON_BG[item.kind],
                ACCENT[item.kind],
              )}
            >
              <Icon size={12.5} strokeWidth={2.2} />
            </span>
            <span className="leading-snug">{item.message}</span>
          </div>
        );
      })}
    </div>
  );
}
