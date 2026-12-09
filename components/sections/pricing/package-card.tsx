"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { money } from "./pricing-logic";
import type { PricingPackage } from "./pricing.config";

export type PackageBasis = {
  /** The package this one builds on, from its "All in X +" line. */
  name: string;
  /** Only what this package adds over that one. */
  plus: string[];
};

type PackageCardProps = {
  pkg: PricingPackage;
  selected: boolean;
  discount: number;
  index: number;
  /** Set when the package builds on the one before it. */
  basis: PackageBasis | null;
  onToggle: () => void;
};

const EASE = [0.23, 1, 0.32, 1] as const;

/**
 * One package in a service, as a choosable sheet.
 *
 * A package that builds on another shows "Everything in X, plus" and only
 * what it adds, rather than repeating the shared lines underneath, so the
 * difference between tiers is the first thing read.
 */
export function PackageCard({ pkg, selected, discount, index, basis, onToggle }: PackageCardProps): React.ReactElement {
  const custom = pkg.price === null;
  const discounted = !custom && discount > 0 ? Math.round((pkg.price as number) * (1 - discount)) : null;
  const feats = basis ? basis.plus : pkg.feats;

  return (
    <motion.button
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      initial={{ opacity: 0, transform: "translateY(10px)" }}
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      transition={{ duration: 0.38, ease: EASE, delay: 0.04 + index * 0.05 }}
      className={cn(
        "group relative isolate flex h-full flex-col overflow-hidden rounded-[20px] p-5 text-left outline-none",
        "transition-[box-shadow,background-color,scale] duration-300 active:scale-[0.985] ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:ring-2 focus-visible:ring-[#7ce9ff]/70",
        selected
          ? "bg-[linear-gradient(165deg,rgb(123_97_255/0.2),rgb(91_124_255/0.07)_55%,rgb(255_255_255/0.015))] shadow-[inset_0_0_0_1.5px_rgb(155_135_255/0.9),inset_0_1px_0_rgb(255_255_255/0.18),0_30px_70px_-34px_rgb(123_97_255/0.95)]"
          : "bg-[linear-gradient(165deg,rgb(255_255_255/0.055),rgb(255_255_255/0.015)_60%)] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.09),inset_0_1px_0_rgb(255_255_255/0.1)] hover:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.2),inset_0_1px_0_rgb(255_255_255/0.12),0_24px_60px_-34px_rgb(0_0_0/0.95)]",
      )}
    >
      {/* Top sheen, the glass catching light along its upper edge. */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-24 bg-[radial-gradient(80%_100%_at_30%_0%,rgb(255_255_255/0.07),transparent_70%)]" />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="font-footer-display text-[1.08rem] font-semibold leading-tight tracking-[-0.02em] text-white">{pkg.name}</h4>
          <p className="mt-1 text-[0.8rem] leading-snug text-white/50">{custom ? "Custom quote" : pkg.desc}</p>
        </div>
        <span
          aria-hidden
          className={cn(
            "grid size-6 shrink-0 place-items-center rounded-full transition-[background-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]",
            selected
              ? "scale-100 bg-[linear-gradient(140deg,#7b61ff,#22a8ff)] shadow-[0_6px_18px_-6px_rgb(123_97_255/0.9)]"
              : "scale-90 shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.22)] group-hover:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.4)]",
          )}
        >
          <Check className={cn("size-3.5 text-white transition-opacity duration-200", selected ? "opacity-100" : "opacity-0")} strokeWidth={2.8} />
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        {custom ? (
          <span className="font-footer-display text-[1.35rem] font-semibold tracking-[-0.03em] text-white">{pkg.desc}</span>
        ) : (
          <>
            <span className="font-footer-display text-[2rem] font-semibold leading-none tracking-[-0.04em] text-white tabular-nums">
              {money(discounted ?? (pkg.price as number))}
            </span>
            {discounted !== null && (
              <>
                <span className="text-[0.9rem] text-white/40 line-through tabular-nums">{money(pkg.price as number)}</span>
                <span className="rounded-full bg-[#22d8ff]/12 px-2 py-0.5 text-[0.7rem] font-semibold text-[#7ce9ff] ring-1 ring-[#22d8ff]/30">
                  {Math.round(discount * 100)}% off
                </span>
              </>
            )}
          </>
        )}
      </div>

      <div className="mt-5 border-t border-white/[0.08] pt-4">
        {basis && (
          <p className="mb-2.5 text-[0.8rem] font-medium text-[#c9c2ff]">Everything in {basis.name}, plus</p>
        )}
        <ul className="flex flex-col gap-2">
          {feats.map((f) => (
            <li key={f} className="flex items-start gap-2.5 text-[0.84rem] leading-snug text-white/80">
              <Check aria-hidden className="mt-[0.18em] size-3.5 shrink-0 text-[#7ce9ff]" strokeWidth={2.4} />
              {f}
            </li>
          ))}
        </ul>
      </div>
    </motion.button>
  );
}
