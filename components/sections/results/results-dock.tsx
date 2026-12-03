"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Globe, MapPin } from "lucide-react";
import { LiquidNavbar, type LiquidNavItem } from "@/components/ui/liquid-glass-navbar";
import type { Scope } from "./results.config";
import { NAV_GLASS } from "./glass";
import { cn } from "@/lib/utils";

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
 * The market switch, docked at the bottom of the screen: the navbar's own water pill (same
 * component, same glass, same drop) with two items, plus a glass chip with the live count.
 * It slides away while the closing call to action is on screen, so it never sits on top of it.
 */
export function ResultsDock({ scope, onScope, count, markets }: ResultsDockProps) {
  const [atEnd, setAtEnd] = useState(false);
  const [ready, setReady] = useState(false);

  // Out of the way over the hero (the chart menus switch markets there), in once the page moves.
  useEffect(() => {
    const onScroll = () => {
      const past = window.scrollY > window.innerHeight * 0.55;
      setReady((r) => (r === past ? r : past));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const end = document.querySelector("[data-results-end]");
    const io = new IntersectionObserver(([e]) => setAtEnd(e.isIntersecting), { threshold: 0.15 });
    if (end) io.observe(end);
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  const show = ready && !atEnd;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="dock"
          className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } }}
          exit={{ opacity: 0, y: 20, transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } }}
        >
          <div className="pointer-events-auto flex items-center gap-2">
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
              <span className="font-footer-display text-[1.05rem] font-semibold text-white tabular-nums">{count}</span>
              <span className="whitespace-nowrap">results · {markets}</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
