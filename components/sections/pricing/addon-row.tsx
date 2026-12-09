"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { money } from "./pricing-logic";
import type { PricingAddon } from "./pricing.config";

type AddonRowProps = {
  addon: PricingAddon;
  qty: number;
  onChange: (delta: number) => void;
};

const EASE = [0.23, 1, 0.32, 1] as const;

/**
 * One extra in the price list: name and unit price on the left, the stepper
 * on the right, and once any are added, the line total under the stepper so
 * the cost of the choice is read where it is made.
 */
export function AddonRow({ addon, qty, onChange }: AddonRowProps): React.ReactElement {
  const on = qty > 0;
  return (
    <li
      className={cn(
        "relative flex items-center justify-between gap-4 px-4 py-3 transition-colors duration-300",
        on ? "bg-[#7b61ff]/[0.08]" : "hover:bg-white/[0.025]",
      )}
    >
      {/* A thin violet edge marks what is in the plan. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-2 left-0 w-[2px] rounded-full bg-[linear-gradient(180deg,#9b87ff,#22a8ff)] transition-opacity duration-300",
          on ? "opacity-100" : "opacity-0",
        )}
      />
      <div className="min-w-0">
        <p className="text-[0.86rem] font-medium leading-tight text-white">{addon.name}</p>
        <p className="mt-1 text-[0.76rem] tabular-nums text-white/45">
          {money(addon.price)} per {addon.unit}
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        <div className="flex items-center gap-0.5 rounded-full bg-white/[0.04] p-0.5 ring-1 ring-white/10">
          <button
            type="button"
            onClick={() => onChange(-1)}
            disabled={!on}
            aria-label={`Remove one ${addon.name}`}
            className="grid size-7 place-items-center rounded-full text-white/70 outline-none transition-[background-color,color,scale] duration-150 hover:bg-white/10 hover:text-white active:scale-[0.92] focus-visible:ring-2 focus-visible:ring-[#7ce9ff]/70 disabled:opacity-25 disabled:hover:bg-transparent"
          >
            <Minus className="size-3" />
          </button>
          <span className="relative grid h-7 w-6 place-items-center overflow-hidden text-[0.84rem] font-semibold tabular-nums text-white" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={qty}
                initial={{ opacity: 0, transform: "translateY(12px)" }}
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                exit={{ opacity: 0, transform: "translateY(-12px)" }}
                transition={{ duration: 0.22, ease: EASE }}
              >
                {qty}
              </motion.span>
            </AnimatePresence>
          </span>
          <button
            type="button"
            onClick={() => onChange(1)}
            aria-label={`Add one ${addon.name}`}
            className="grid size-7 place-items-center rounded-full bg-[linear-gradient(140deg,#7b61ff,#5b7cff)] text-white outline-none transition-[scale,filter] duration-150 hover:brightness-110 active:scale-[0.92] focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <Plus className="size-3" />
          </button>
        </div>
        <span
          className={cn(
            "text-[0.72rem] font-medium tabular-nums text-[#c9c2ff] transition-opacity duration-200",
            on ? "opacity-100" : "opacity-0",
          )}
          aria-hidden={!on}
        >
          {money(qty * addon.price)}
        </span>
      </div>
    </li>
  );
}
