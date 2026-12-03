"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { MARKETS, type Industry, type Market, type Result, type Scope } from "./results.config";
import { NAV_DROP, NAV_GLASS } from "./glass";
import { RiseWords } from "./rise-words";

type ResultsLedgerProps = {
  scope: Scope;
  results: Result[];
  market: Market | null;
  onClearMarket: () => void;
  onSelect: (r: Result) => void;
};

/**
 * Every visible account as a row: the full record, filterable by industry, and by market when
 * one is picked in the market list above. Rows fade in on a filter change (no layout animation
 * across dozens of rows). Hover runs a cursor spotlight written straight to the row's style.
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
  const active = industry !== "All" && !industries.some(([i]) => i === industry) ? "All" : industry;
  const rows = active === "All" ? inMarket : inMarket.filter((r) => r.industry === active);

  const chip = (on: boolean) =>
    cn(
      "inline-flex h-10 items-center gap-2 rounded-full px-4 font-footer-text text-[0.82rem] transition-colors duration-200",
      on ? cn(NAV_DROP, "text-white") : "text-white/55 hover:text-white",
    );

  return (
    <section id="ledger" className="relative mx-auto max-w-[1440px] px-[clamp(1.25rem,5vw,4rem)] py-[clamp(5rem,12vh,9rem)]">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div>
          <p className="mb-5 font-footer-text text-[0.72rem] uppercase tracking-[0.22em] text-white/45">( The ledger )</p>
          <RiseWords
            lines={scope === "international" ? ["Every account,", "on the record."] : ["Every Pakistan", "account."]}
            accentFrom={1}
            className="text-[clamp(2.4rem,5.6vw,5rem)] text-white"
          />
        </div>
        <p className="max-w-[34ch] font-footer-text text-[0.95rem] leading-[1.55] text-white/55">
          Each row is one account, copied from the dashboard it was earned in. Open a row for the full numbers.
        </p>
      </div>

      <div className={cn(NAV_GLASS, "mt-10 flex w-fit max-w-full flex-wrap items-center gap-1 rounded-[26px] p-1.5")} role="toolbar" aria-label="Filter by industry">
        <button type="button" className={chip(active === "All")} aria-pressed={active === "All"} onClick={() => setIndustry("All")}>
          All <span className="tabular-nums text-white/40">{inMarket.length}</span>
        </button>
        {industries.map(([name, n]) => (
          <button key={name} type="button" className={chip(active === name)} aria-pressed={active === name} onClick={() => setIndustry(name)}>
            {name} <span className="tabular-nums text-white/40">{n}</span>
          </button>
        ))}
        {market && (
          <button type="button" className={cn(chip(true), "ml-1")} onClick={onClearMarket} aria-label={`Clear ${MARKETS[market].name}`}>
            {MARKETS[market].name} <X size={14} />
          </button>
        )}
      </div>

      <ol key={`${scope}-${market ?? "all"}-${active}`} className="mt-10 border-t border-white/10">
        {rows.map((r, i) => (
          <motion.li
            key={r.id}
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 10) * 0.035 }}
          >
            <button
              type="button"
              onClick={() => onSelect(r)}
              onPointerMove={(e) => {
                const b = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty("--lx", `${e.clientX - b.left}px`);
              }}
              className="group relative grid w-full grid-cols-[2.5rem_1fr_auto] items-center gap-x-4 gap-y-1 border-b border-white/10 py-5 text-left md:grid-cols-[3rem_1.5fr_1fr_1.2fr_1.5fr_2rem] md:py-6"
            >
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 [background:radial-gradient(260px_circle_at_var(--lx,50%)_50%,rgba(34,216,255,0.09),transparent_70%)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
              />
              <span className="font-footer-text text-[0.78rem] tabular-nums text-white/35">{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0">
                <span className="block truncate font-footer-display text-[1.2rem] font-medium tracking-[-0.02em] text-white md:text-[1.35rem]">{r.client}</span>
                <span className="block font-footer-text text-[0.78rem] text-white/45">{r.industry}</span>
              </span>
              <span className="hidden font-footer-text text-[0.88rem] text-white/60 md:block">{r.place}</span>
              <span className="hidden font-footer-text text-[0.88rem] text-white/60 md:block">{r.channel}</span>
              <span className="col-span-2 col-start-2 flex items-baseline gap-3 md:col-span-1 md:col-start-auto">
                <span className="font-footer-display text-[1.5rem] font-semibold tracking-[-0.03em] text-white transition-colors duration-300 md:text-[1.75rem] [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[#9befff]">
                  {r.headline.value}
                </span>
                <span className="font-footer-text text-[0.8rem] leading-tight text-white/50">{r.headline.label}</span>
              </span>
              <ArrowUpRight
                size={18}
                className="col-start-3 row-start-1 justify-self-end text-white/30 transition-[transform,color] duration-300 md:col-start-auto md:row-start-auto [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-white"
              />
            </button>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
