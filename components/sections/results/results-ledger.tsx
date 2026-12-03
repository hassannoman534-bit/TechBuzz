"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { GlowingText } from "@/components/ui/glowing-text";
import { MARKETS, type Industry, type Market, type Result, type Scope } from "./results.config";
import { NAV_GLASS } from "./glass";
import { Micro } from "./micro";

type ResultsLedgerProps = {
  scope: Scope;
  results: Result[];
  market: Market | null;
  onClearMarket: () => void;
  onSelect: (r: Result) => void;
};

/**
 * Every visible account as a row, filterable by industry and by the market picked above. Rows fade
 * in on a filter change rather than animating their layout, because moving thirty rows at once
 * costs a frame budget this page spends elsewhere.
 */
export function ResultsLedger({ scope, results, market, onClearMarket, onSelect }: ResultsLedgerProps) {
  const [industry, setIndustry] = useState<Industry | "All">("All");
  const reduce = useReducedMotionSafe();

  const inMarket = useMemo(() => (market ? results.filter((r) => r.market === market) : results), [results, market]);
  const industries = useMemo(() => {
    const counts = new Map<Industry, number>();
    inMarket.forEach((r) => counts.set(r.industry, (counts.get(r.industry) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [inMarket]);
  const active: Industry | "All" = industry !== "All" && !industries.some(([i]) => i === industry) ? "All" : industry;
  const rows = active === "All" ? inMarket : inMarket.filter((r) => r.industry === active);

  const tabs: { key: Industry | "All"; label: string; n: number }[] = [
    { key: "All", label: "All", n: inMarket.length },
    ...industries.map(([name, n]) => ({ key: name as Industry | "All", label: name, n })),
  ];

  return (
    <section id="ledger" className="relative mx-auto max-w-[1440px] px-[clamp(1.25rem,5vw,4rem)] py-[clamp(5rem,12vh,9rem)]">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div>
          <Micro rule className="mb-6">The ledger</Micro>
          <GlowingText
            lines={scope === "international" ? ["Every account,", "on the record."] : ["Every Pakistan", "account."]}
            className="text-[clamp(2.4rem,5.6vw,5rem)]"
          />
        </div>
        <p className="max-w-[34ch] font-footer-text text-[0.95rem] leading-[1.55] text-white/55">
          Each row is one account, copied from the dashboard it was earned in. Open a row for the full numbers.
        </p>
      </div>

      {/* Filter rail: one glass track, a single lit indicator that travels between the segments. */}
      <div className="mt-[clamp(2rem,5vh,3rem)] flex flex-wrap items-center gap-3">
        <div
          role="radiogroup"
          aria-label="Filter by industry"
          className={cn(
            NAV_GLASS,
            "flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full p-1.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          )}
        >
          {tabs.map((t) => {
            const on = active === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setIndustry(t.key)}
                className={cn(
                  "relative inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 font-footer-text text-[0.82rem] transition-colors duration-300",
                  on ? "text-white" : "text-white/50 hover:text-white/85",
                )}
              >
                {on && (
                  <motion.span
                    aria-hidden
                    layoutId="ledger-filter"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 38, mass: 0.7 }}
                    className="absolute inset-0 -z-10 rounded-full bg-[linear-gradient(180deg,rgba(255,255,255,0.14),rgba(255,255,255,0.05))] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_-10px_rgba(0,0,0,0.9)]"
                  />
                )}
                <span className="relative">{t.label}</span>
                <span className={cn("relative font-footer-display text-[0.72rem] tabular-nums", on ? "text-[#22d8ff]" : "text-white/30")}>
                  {String(t.n).padStart(2, "0")}
                </span>
              </button>
            );
          })}
        </div>

        {market && (
          <button
            type="button"
            onClick={onClearMarket}
            className={cn(NAV_GLASS, "inline-flex h-10 items-center gap-2 rounded-full px-4 font-footer-text text-[0.82rem] text-white transition-colors duration-200 hover:bg-white/10")}
            aria-label={`Clear the ${MARKETS[market].name} filter`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#2cf5b0]" />
            {MARKETS[market].name}
            <X size={13} className="text-white/60" />
          </button>
        )}
      </div>

      <ol key={`${scope}-${market ?? "all"}-${active}`} className="mt-[clamp(1.75rem,4vh,2.5rem)] border-t border-white/10">
        {rows.map((r, i) => (
          <motion.li
            key={r.id}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 10) * 0.03 }}
          >
            <button
              type="button"
              onClick={() => onSelect(r)}
              onPointerMove={(e) => {
                const b = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty("--lx", `${e.clientX - b.left}px`);
              }}
              className="group relative grid w-full grid-cols-[2.5rem_1fr_auto] items-center gap-x-4 gap-y-1 overflow-hidden border-b border-white/10 py-5 text-left transition-transform duration-[450ms] ease-[cubic-bezier(.16,1,.3,1)] md:grid-cols-[3rem_1.5fr_1fr_1.2fr_1.5fr_2rem] md:py-6 [@media(hover:hover)_and_(pointer:fine)]:hover:translate-x-1"
            >
              <span aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 [background:radial-gradient(300px_circle_at_var(--lx,50%)_50%,rgba(34,216,255,0.08),transparent_70%)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100" />
              <span aria-hidden className="pointer-events-none absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 bg-[linear-gradient(90deg,rgba(34,216,255,0.8),transparent)] transition-transform duration-[700ms] ease-[cubic-bezier(.16,1,.3,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-x-100" />

              <Micro className="text-white/30">{String(i + 1).padStart(2, "0")}</Micro>
              <span className="min-w-0">
                <span className="block truncate font-footer-display text-[1.2rem] font-medium tracking-[-0.02em] text-white md:text-[1.35rem]">{r.client}</span>
                <span className="mt-1 block font-footer-text text-[0.78rem] text-white/45">{r.industry}</span>
              </span>
              <span className="hidden font-footer-text text-[0.88rem] text-white/60 md:block">{r.place}</span>
              <span className="hidden font-footer-text text-[0.88rem] text-white/60 md:block">{r.channel}</span>
              <span className="col-span-2 col-start-2 flex items-baseline gap-3 md:col-span-1 md:col-start-auto">
                <span className="font-footer-display text-[1.5rem] font-semibold tracking-[-0.03em] text-white transition-colors duration-500 md:text-[1.75rem] [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[#9befff]">
                  {r.headline.value}
                </span>
                <span className="font-footer-text text-[0.8rem] leading-tight text-white/50">{r.headline.label}</span>
              </span>
              <ArrowUpRight
                size={18}
                className="col-start-3 row-start-1 justify-self-end text-white/25 transition-[transform,color] duration-[450ms] ease-[cubic-bezier(.16,1,.3,1)] md:col-start-auto md:row-start-auto [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-1 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-1 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-white"
              />
            </button>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
