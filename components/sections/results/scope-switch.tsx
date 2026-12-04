"use client";

import { motion } from "framer-motion";
import { Globe, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import type { Scope } from "./results.config";
import { NAV_GLASS } from "./glass";

type ScopeSwitchProps = {
  scope: Scope;
  onScope: (s: Scope) => void;
  className?: string;
};

const ITEMS: { key: Scope; label: string; icon: typeof Globe }[] = [
  { key: "international", label: "International", icon: Globe },
  { key: "local", label: "Local", icon: MapPin },
];

/**
 * The market switch in the hero, in the navbar's glass but built in CSS: the docked pill at the
 * foot of the page already owns a WebGL canvas, and a second one at the top of the same page is a
 * context this build does not need to spend.
 */
export function ScopeSwitch({ scope, onScope, className }: ScopeSwitchProps) {
  const reduce = useReducedMotionSafe();

  return (
    <div role="radiogroup" aria-label="Choose markets" className={cn(NAV_GLASS, "inline-flex items-center gap-0.5 rounded-full p-1.5", className)}>
      {ITEMS.map(({ key, label, icon: Icon }) => {
        const on = scope === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onScope(key)}
            className={cn(
              "relative inline-flex h-9 items-center gap-2 rounded-full px-4 font-footer-text text-[0.82rem] transition-colors duration-300",
              on ? "text-white" : "text-white/50 hover:text-white/85",
            )}
          >
            {on && (
              <motion.span
                aria-hidden
                layoutId="hero-scope"
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 430, damping: 38, mass: 0.7 }}
                className="absolute inset-0 -z-10 rounded-full bg-[radial-gradient(120%_140%_at_30%_0%,rgba(255,255,255,0.28),rgba(255,255,255,0)_55%),rgba(255,255,255,0.12)] shadow-[inset_0_1px_1px_rgba(255,255,255,0.55),inset_0_-2px_6px_rgba(0,162,255,0.22),inset_0_0_0_1px_rgba(255,255,255,0.3)]"
              />
            )}
            <Icon size={15} strokeWidth={1.8} className={on ? "text-[#9befff]" : ""} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
