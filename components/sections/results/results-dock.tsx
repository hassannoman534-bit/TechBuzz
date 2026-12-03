"use client";

import { useEffect, useRef, useState } from "react";
import { Globe, MapPin } from "lucide-react";
import { LiquidNavbar, type LiquidNavItem } from "@/components/ui/liquid-glass-navbar";
import { cn } from "@/lib/utils";
import type { Scope } from "./results.config";
import { NAV_GLASS } from "./glass";

const ICON = { size: 17, strokeWidth: 1.8 } as const;
const ITEMS: LiquidNavItem[] = [
  { label: "International", icon: <Globe {...ICON} />, fx: "spin" },
  { label: "Local", icon: <MapPin {...ICON} />, fx: "pop" },
];
const SCOPES: Scope[] = ["international", "local"];

type ResultsDockProps = {
  scope: Scope;
  onScope: (s: Scope) => void;
  count: number;
  markets: string;
};

/**
 * The market switch, docked at the foot of the screen.
 *
 * It is mounted for the life of the page and only ever moves: the pill owns a WebGL canvas, and
 * mounting it on a scroll threshold meant a new context, a new shader and a visible flash every
 * time it appeared. Now it slides out of view instead, with pointer events and tab focus removed
 * while it is away. It stays out over the hero, where the two cards already carry the same switch,
 * and over the closing call to action, where it would sit on top of the buttons.
 */
export function ResultsDock({ scope, onScope, count, markets }: ResultsDockProps) {
  const [shown, setShown] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let atEnd = false;
    let past = false;
    let raf = 0;
    const apply = () => {
      raf = 0;
      setShown((s) => (s === (past && !atEnd) ? s : past && !atEnd));
    };
    const onScroll = () => {
      past = window.scrollY > window.innerHeight * 0.72;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const end = document.querySelector("[data-results-end]");
    const io = new IntersectionObserver(
      ([e]) => {
        atEnd = e.isIntersecting;
        if (!raf) raf = requestAnimationFrame(apply);
      },
      { threshold: 0, rootMargin: "0px 0px -35% 0px" },
    );
    if (end) io.observe(end);
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={wrap}
      aria-hidden={!shown}
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3",
        "transition-[transform,opacity] duration-[520ms] ease-[cubic-bezier(.16,1,.3,1)] will-change-transform",
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[160%] opacity-0",
      )}
      inert={!shown}
    >
      <div className={cn("flex items-center gap-2", shown && "pointer-events-auto")}>
        <LiquidNavbar
          tone="dark"
          compact={false}
          dropInset={3}
          ariaLabel="Choose markets"
          items={ITEMS}
          active={SCOPES.indexOf(scope)}
          onSelect={(i) => onScope(SCOPES[i])}
        />
        <div className={cn(NAV_GLASS, "hidden h-[50px] items-center gap-3 rounded-full px-5 text-[0.8rem] text-white/70 sm:flex")}>
          <span className="font-footer-display text-[1.05rem] font-semibold tabular-nums text-white">{count}</span>
          <span className="whitespace-nowrap">results · {markets}</span>
        </div>
      </div>
    </div>
  );
}
