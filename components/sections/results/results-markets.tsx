"use client";

import type { CSSProperties } from "react";
import { useLenis } from "lenis/react";
import { GlowingText } from "@/components/ui/glowing-text";
import { MARKETS, type Market, type Result } from "./results.config";
import { Micro } from "./micro";

type ResultsMarketsProps = {
  rows: { market: Market; count: number; top: Result }[];
  onPick: (m: Market) => void;
};

/**
 * The markets, set as a list of giant names. At rest each name is an outline; on hover its solid
 * letters rise through the line one after another, left to right, and the best result there slides
 * in beside it. Letters carry their stagger in a custom property that only applies on the way in,
 * so the name fills in sequence and clears all at once, which keeps leaving faster than arriving.
 * Click a row to filter the ledger to that market.
 */
export function ResultsMarkets({ rows, onPick }: ResultsMarketsProps) {
  const lenis = useLenis();

  return (
    <section className="relative mx-auto max-w-[1440px] px-[clamp(1.25rem,5vw,4rem)] pt-[clamp(5rem,12vh,9rem)]">
      <Micro rule className="mb-6">Where</Micro>
      <GlowingText lines={["Five markets,", "one team in Lahore."]} className="text-[clamp(2.4rem,5.6vw,5rem)]" />

      <ul className="mt-[clamp(2.5rem,6vh,4rem)] border-t border-white/10">
        {rows.map(({ market, count, top }, i) => (
          <li key={market}>
            <button
              type="button"
              onClick={() => {
                onPick(market);
                const el = document.getElementById("ledger");
                if (el) lenis?.scrollTo(el, { offset: -40 });
              }}
              className="group relative grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-[clamp(0.75rem,2vw,1.75rem)] border-b border-white/10 py-[clamp(0.75rem,1.8vh,1.25rem)] text-left outline-none"
            >
              <span aria-hidden className="pointer-events-none absolute inset-x-0 inset-y-px -z-10 origin-left scale-x-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.05),transparent_60%)] transition-transform duration-[700ms] ease-[cubic-bezier(.16,1,.3,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-x-100 group-focus-visible:scale-x-100" />

              <Micro className="w-7 justify-center text-white/25 transition-colors duration-500 group-hover:text-[#22d8ff]/80">
                {String(i + 1).padStart(2, "0")}
              </Micro>

              <span className="relative block overflow-hidden pb-[0.08em] font-footer-display text-[clamp(2.1rem,7.4vw,6.4rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
                <span aria-hidden className="block text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.26)]">
                  {MARKETS[market].name}
                </span>
                <span aria-hidden className="absolute inset-0 block text-white">
                  {Array.from(MARKETS[market].name).map((ch, c) => (
                    <span
                      key={`${ch}-${c}`}
                      className="inline-block translate-y-[105%] opacity-0 transition-[transform,opacity] duration-[260ms] ease-[cubic-bezier(.16,1,.3,1)] will-change-transform [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover:[transition-delay:var(--d)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:[transition-duration:620ms] group-focus-visible:translate-y-0 group-focus-visible:opacity-100 [@media(pointer:coarse)]:translate-y-0 [@media(pointer:coarse)]:opacity-100"
                      style={{ "--d": `${c * 26}ms` } as CSSProperties}
                    >
                      {ch === " " ? " " : ch}
                    </span>
                  ))}
                </span>
                <span className="sr-only">{MARKETS[market].name}</span>
              </span>

              <span className="flex items-center gap-[clamp(1rem,3vw,3rem)]">
                <span className="hidden text-right md:block">
                  <span className="block translate-x-4 font-footer-display text-[1.6rem] font-semibold tracking-[-0.03em] text-white opacity-0 transition-[opacity,transform] duration-[620ms] ease-[cubic-bezier(.16,1,.3,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
                    {top.headline.value}
                  </span>
                  <span className="mt-1 block translate-x-4 font-footer-text text-[0.78rem] text-white/50 opacity-0 transition-[opacity,transform] duration-[620ms] ease-[cubic-bezier(.16,1,.3,1)] [transition-delay:60ms] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
                    {top.client}, {top.headline.label}
                  </span>
                </span>
                <Micro className="text-white/40">
                  {String(count).padStart(2, "0")} {count === 1 ? "account" : "accounts"}
                </Micro>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
