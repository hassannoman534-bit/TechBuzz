"use client";

import { useLenis } from "lenis/react";
import { MARKETS, type Market, type Result } from "./results.config";
import { RiseWords } from "./rise-words";

type ResultsMarketsProps = {
  rows: { market: Market; count: number; top: Result }[];
  onPick: (m: Market) => void;
};

/**
 * The markets as a giant type list. Outline at rest; on hover the name fills and the best
 * result there slides in beside it. Click one to filter the ledger to that market and glide
 * down to it. Opacity and transform only, hover on fine pointers only.
 */
export function ResultsMarkets({ rows, onPick }: ResultsMarketsProps) {
  const lenis = useLenis();

  return (
    <section className="relative mx-auto max-w-[1440px] px-[clamp(1.25rem,5vw,4rem)] pt-[clamp(5rem,12vh,9rem)]">
      <p className="mb-5 font-footer-text text-[0.72rem] uppercase tracking-[0.22em] text-white/45">( Where )</p>
      <RiseWords lines={["Five markets,", "one team in Lahore."]} accentFrom={1} className="text-[clamp(2.4rem,5.6vw,5rem)] text-white" />

      <ul className="mt-12 border-t border-white/10">
        {rows.map(({ market, count, top }) => (
          <li key={market}>
            <button
              type="button"
              onClick={() => {
                onPick(market);
                const el = document.getElementById("ledger");
                if (el) lenis?.scrollTo(el, { offset: -40 });
              }}
              className="group relative grid w-full grid-cols-[1fr_auto] items-center gap-6 border-b border-white/10 py-[clamp(0.9rem,2vh,1.4rem)] text-left"
            >
              <span className="relative block font-footer-display text-[clamp(2.6rem,8.4vw,7.5rem)] font-semibold leading-[0.95] tracking-[-0.045em]">
                <span className="text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.28)]">{MARKETS[market].name}</span>
                <span
                  aria-hidden
                  className="text-spectrum absolute inset-0 opacity-0 transition-opacity duration-500 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(pointer:coarse)]:opacity-100"
                >
                  {MARKETS[market].name}
                </span>
              </span>
              <span className="flex items-center gap-[clamp(1rem,3vw,3rem)]">
                <span className="hidden translate-x-3 text-right opacity-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(.16,1,.3,1)] md:block [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100">
                  <span className="block font-footer-display text-[1.7rem] font-semibold tracking-[-0.03em] text-white">{top.headline.value}</span>
                  <span className="block font-footer-text text-[0.8rem] text-white/55">
                    {top.client}, {top.headline.label}
                  </span>
                </span>
                <span className="font-footer-text text-[0.85rem] tabular-nums text-white/45">
                  {String(count).padStart(2, "0")} {count === 1 ? "account" : "accounts"}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
