"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { House, LayoutGrid, Info, type LucideIcon } from "lucide-react";

type Tab = {
  href: string;
  label: string;
  Icon: LucideIcon;
};

const TABS: Tab[] = [
  { href: "/", label: "Beranda", Icon: House },
  { href: "/tools", label: "Tools", Icon: LayoutGrid },
  { href: "/info", label: "Info", Icon: Info },
];

/** Lebar dasar pill dalam px. Skala dihitung dari lebar tombol / nilai ini. */
const BASE_WIDTH = 100;
const SPRING = "transform 560ms cubic-bezier(0.2, 1.25, 0.32, 1)";

type Slot = { x: number; width: number };

function activeIndex(pathname: string): number {
  if (pathname === "/") return 0;
  const found = TABS.findIndex((tab) => tab.href !== "/" && pathname.startsWith(tab.href));
  return found === -1 ? 0 : found;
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

  const measure = useCallback(() => {
    const bar = barRef.current;
    if (!bar) return;
    const barRect = bar.getBoundingClientRect();
    const next = TABS.map((_, index) => {
      const el = buttonsRef.current[index];
      if (!el) return { x: 0, width: 0 };
      const rect = el.getBoundingClientRect();
      return { x: rect.left - barRect.left, width: rect.width };
    });
    setSlots(next);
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
      if (!bar) return current;
      const left = bar.getBoundingClientRect().left;
      const x = clientX - left;
      let best = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      slots.forEach((slot, index) => {
        const center = slot.x + slot.width / 2;
        const distance = Math.abs(center - x);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = index;
        }
      });
      return best;
    },
    [current, slots],
  );

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const bar = barRef.current;
    if (!bar) return;
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, moved: false };
    setDragging(true);
    setDragX(event.clientX - bar.getBoundingClientRect().left);
    bar.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const bar = barRef.current;
    if (!drag || !bar || drag.pointerId !== event.pointerId) return;
    if (Math.abs(event.clientX - drag.startX) > 6) drag.moved = true;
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
      }, 80);
      setCurrent(index);
      const target = TABS[index];
      if (target.href !== pathname) router.push(target.href);
    }
  };

  const hoveredIndex = dragging && dragX !== null ? nearestIndex(dragX + (barRef.current?.getBoundingClientRect().left ?? 0)) : null;
  const visualIndex = hoveredIndex ?? current;
  const slot = slots[visualIndex];

  const indicatorStyle: React.CSSProperties | undefined = slot
    ? {
        width: BASE_WIDTH,
        transform: `translate3d(${(dragging && dragX !== null ? dragX - slot.width / 2 : slot.x)}px, 0, 0) scaleX(${
          (slot.width / BASE_WIDTH) * (dragging ? 1.045 : 1)
        })`,
        transformOrigin: "left center",
        transition: dragging ? "none" : SPRING,
      }
    : undefined;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom,0px)+14px)]">
      <nav
        ref={barRef}
        aria-label="Navigasi utama"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{ touchAction: "none" }}
        className="jelly pointer-events-auto relative flex w-full max-w-[26rem] items-center gap-1 rounded-full p-1.5 select-none"
      >
        {/* Kilau tipis di tepi atas, meniru pantulan cahaya pada kaca. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-6 top-0 h-px rounded-full bg-gradient-to-r from-transparent via-white/40 to-transparent"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
        >
          <span className="absolute -top-8 left-1/2 h-16 w-40 -translate-x-1/2 rounded-full bg-white/[0.07] blur-xl" />
        </span>

        {/* Pill aktif: satu elemen, digerakkan transform agar tetap di compositor. */}
        <span
          aria-hidden
          style={indicatorStyle}
          className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 rounded-full bg-white shadow-[0_6px_18px_-6px_rgba(0,0,0,0.6),inset_0_-1px_0_rgba(0,0,0,0.12)]"
        />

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
              aria-current={current === index ? "page" : undefined}
              aria-label={tab.label}
              onClick={() => {
                if (suppressClick.current) return;
                setCurrent(index);
                if (tab.href !== pathname) router.push(tab.href);
              }}
              className={`relative z-10 flex h-11 flex-1 items-center justify-center gap-2 rounded-full transition-colors duration-300 ${
                active ? "text-[#0a0a0c]" : "text-white/55 hover:text-white/80"
              }`}
            >
              <Icon size={17} strokeWidth={active ? 2 : 1.75} />
              <span className={`text-[12.5px] tracking-tight ${active ? "font-semibold" : "font-medium"}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
