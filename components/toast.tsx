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

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((item: ToastItem) => {
    setItems((current) => [...current.slice(-2), item]);
    window.setTimeout(() => {
      setItems((current) => current.filter((entry) => entry.id !== item.id));
    }, 2400);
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
              "flex max-w-sm items-center gap-2.5 rounded-full border border-white/10 bg-[#1c1c21]/95 px-4 py-2.5 text-[13px] text-white/90 shadow-[0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-xl",
              "animate-[ntp-toast-in_220ms_cubic-bezier(0.22,1,0.36,1)]",
              item.kind === "error" && "text-red-200/90",
            )}
          >
            <Icon size={15} strokeWidth={1.75} className="shrink-0 opacity-80" />
            <span className="leading-snug">{item.message}</span>
          </div>
        );
      })}
    </div>
  );
}
