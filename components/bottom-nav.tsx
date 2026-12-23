"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { House, Info, LayoutGrid, type LucideIcon } from "lucide-react";
import { play } from "@/lib/sound";

type Tab = { href: string; label: string; Icon: LucideIcon };

const TABS: Tab[] = [
  { href: "/", label: "Beranda", Icon: House },
  { href: "/tools", label: "Tools", Icon: LayoutGrid },
  { href: "/info", label: "Info", Icon: Info },
];

/** Lebar acuan pill; skala dihitung dari lebar tombol / nilai ini. */
const BASE_WIDTH = 100;
const SPRING = "transform 560ms cubic-bezier(0.34, 1.56, 0.64, 1)";

type Slot = { x: number; width: number };

function activeIndex(pathname: string): number {
  if (pathname === "/") return 0;
  const found = TABS.findIndex((tab) => tab.href !== "/" && pathname.startsWith(tab.href));
  return found === -1 ? 0 : found;
}

function buzz(ms = 6) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // perangkat tanpa getaran: abaikan
  }
}

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  const barRef = useRef<HTMLDivElement>(null);
  const buttonsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const dragRef = useRef<{ pointerId: number; startX: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const [slots, setSlots] = useState<Slot[]>([]);
  const [current, setCurrent] = useState(() => activeIndex(pathname));
  const [dragX, setDragX] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const measure = useCallback(() => {
    const bar = barRef.current;
    if (!bar) return;
    const barRect = bar.getBoundingClientRect();
    setSlots(
      TABS.map((_, index) => {
        const el = buttonsRef.current[index];
        if (!el) return { x: 0, width: 0 };
        const rect = el.getBoundingClientRect();
        return { x: rect.left - barRect.left, width: rect.width };
      }),
    );
  }, []);

  useEffect(() => {
    measure();
    const bar = barRef.current;
    if (!bar || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  useEffect(() => {
    setCurrent(activeIndex(pathname));
  }, [pathname]);

  const nearestIndex = useCallback(
    (clientX: number): number => {
      const bar = barRef.current;
      if (!bar || slots.length === 0) return current;
      const x = clientX - bar.getBoundingClientRect().left;
      let best = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      slots.forEach((slot, index) => {
        const distance = Math.abs(slot.x + slot.width / 2 - x);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = index;
        }
      });
      return best;
    },
    [current, slots],
  );

  const go = useCallback(
    (index: number) => {
      const target = TABS[index];
      if (!target) return;
      setCurrent(index);
      if (target.href !== pathname) {
        play("tab");
        buzz();
        router.push(target.href);
      }
    },
    [pathname, router],
  );

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const bar = barRef.current;
    if (!bar) return;
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, moved: false };
    try {
      bar.setPointerCapture(event.pointerId);
    } catch {
      // pointer capture tidak selalu tersedia; drag tetap jalan.
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const bar = barRef.current;
    if (!drag || !bar || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved) {
      // Tap biasa tidak boleh menggeser pill; drag baru mulai setelah 6px.
      if (Math.abs(dx) <= 6) return;
      drag.moved = true;
      setDragging(true);
    }
    setDragX(event.clientX - bar.getBoundingClientRect().left);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const bar = barRef.current;
    if (!drag || !bar || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;

    const index = nearestIndex(event.clientX);
    setDragging(false);
    setDragX(null);

    if (drag.moved) {
      suppressClick.current = true;
      window.setTimeout(() => {
        suppressClick.current = false;
      }, 90);
      go(index);
    }
  };

  const visualIndex =
    dragging && dragX !== null
      ? nearestIndex(dragX + (barRef.current?.getBoundingClientRect().left ?? 0))
      : current;

  const slot = slots[visualIndex];
  const scale = slot && slot.width > 0 ? slot.width / BASE_WIDTH : 0;

  const indicatorStyle: React.CSSProperties | undefined = slot
    ? {
        width: BASE_WIDTH,
        transform: `translate3d(${
          dragging && dragX !== null ? dragX - slot.width / 2 : slot.x
        }px, 0, 0) scaleX(${scale * (dragging ? 1.06 : 1)}) scaleY(${dragging ? 0.9 : 1})`,
        transformOrigin: "left center",
        transition: dragging || reduced ? "none" : SPRING,
      }
    : undefined;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom,0px)+12px)]">
      <nav
        ref={barRef}
        aria-label="Navigasi utama"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{ touchAction: "none" }}
        className="liquid-nav pointer-events-auto relative flex w-full max-w-[23rem] items-center gap-0.5 rounded-full p-1.5 select-none"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-8 top-0 h-px rounded-full bg-gradient-to-r from-transparent via-fg/50 to-transparent"
        />
        <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
          <span className="absolute -top-10 left-1/2 h-20 w-44 -translate-x-1/2 rounded-full bg-fg/[0.07] blur-2xl" />
        </span>

        <span aria-hidden style={indicatorStyle} className="nav-pill pointer-events-none absolute top-1.5 bottom-1.5 left-0 rounded-full" />

        {TABS.map((tab, index) => {
          const active = visualIndex === index;
          const Icon = tab.Icon;
          return (
            <button
              key={tab.href}
              ref={(el) => {
                buttonsRef.current[index] = el;
              }}
              type="button"
              aria-label={tab.label}
              aria-current={current === index ? "page" : undefined}
              onClick={() => {
                if (suppressClick.current) return;
                go(index);
              }}
              className={`press relative z-10 flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full ${
                active ? "text-fg" : "text-fg/62 hover:text-fg"
              }`}
            >
              <Icon
                size={17}
                strokeWidth={active ? 2.15 : 1.75}
                className={`shrink-0 transition-transform duration-300 ${
                  active ? "scale-[1.06]" : "scale-100"
                }`}
              />
              <span
                className={`truncate text-[11.5px] tracking-[-0.01em] ${
                  active ? "font-semibold" : "font-medium"
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
