"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useLenis } from "lenis/react";
import { GlowingText } from "@/components/ui/glowing-text";
import { useFinePointer } from "@/lib/use-fine-pointer";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { cn } from "@/lib/utils";
import { MARKETS, type Market, type Result } from "./results.config";
import { FLAGS } from "./flags";
import { Micro } from "./micro";

type ResultsMarketsProps = {
  rows: { market: Market; count: number; top: Result }[];
  onPick: (m: Market) => void;
};

/** So the heading counts what is actually on the page rather than a number written by hand. */
const COUNT_WORD: Record<number, string> = { 1: "One", 2: "Two", 3: "Three", 4: "Four", 5: "Five", 6: "Six", 7: "Seven", 8: "Eight" };
/**
 * Per character delays. Arriving runs left to right; leaving runs right to left, and used to be so
 * quick across the two that it read as the fill simply switching off. Leaving is still the faster of
 * the two, but now slow enough to see the direction it goes in.
 */
const IN_STEP = 26;
const OUT_STEP = 26;

/**
 * The markets, set as a list of giant names.
 *
 * Both layers of each name are drawn from the same per-character spans: the outline and the fill
 * then share one set of advances. Rendering the outline as a plain string and the fill as inline
 * blocks put the two a few pixels apart, because a string keeps its kerning and a row of inline
 * blocks does not.
 *
 * Letters rise into place left to right and drop away right to left, each carrying both delays as
 * custom properties, so arriving and leaving are both sequenced and leaving stays the quicker of
 * the two. The country's flag rides the pointer while a row is under it.
 */
export function ResultsMarkets({ rows, onPick }: ResultsMarketsProps) {
  const lenis = useLenis();
  const fine = useFinePointer();
  const reduce = useReducedMotionSafe();
  const list = useRef<HTMLUListElement>(null);
  const puck = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<Market | null>(null);
  /**
   * Which flag the badge is showing, and the one it is replacing. Held apart from `over` so the badge
   * keeps its face while it fades out on the way off the list, and so moving between two rows has
   * something to animate from rather than cross fading in place.
   */
  const [face, setFace] = useState<{ cur: Market | null; prev: Market | null }>({ cur: null, prev: null });
  const overRef = useRef<Market | null>(null);
  useLayoutEffect(() => {
    overRef.current = over;
  }, [over]);

  const enter = (m: Market) => {
    setOver(m);
    setFace((f) => (f.cur === m ? f : { cur: m, prev: f.cur }));
  };
  const leave = (m: Market) => setOver((o) => (o === m ? null : o));

  /**
   * The flag badge. It lags the pointer, banks into the direction it is travelling and settles
   * flat when the pointer stops, then drops away when it leaves the list. One loop, written
   * straight to the two elements, and it stops as soon as everything has settled.
   */
  useEffect(() => {
    const host = list.current;
    const el = puck.current;
    const card = plate.current;
    if (!host || !el || !card || !fine || reduce) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let tilt = 0;
    let open = 0;
    let started = false;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = 1 - Math.exp(-dt * 13);
      const dx = (tx - x) * k;
      const dy = (ty - y) * k;
      x += dx;
      y += dy;
      // bank with the travel, and let it fall back to flat on its own
      const want = Math.max(-13, Math.min(13, dx * 0.85));
      tilt += (want - tilt) * (1 - Math.exp(-dt * 9));
      const goal = overRef.current ? 1 : 0;
      open += (goal - open) * (1 - Math.exp(-dt * (goal ? 12 : 16)));
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      card.style.transform = `rotate(${tilt.toFixed(2)}deg) scale(${(0.72 + 0.28 * open).toFixed(3)})`;
      card.style.opacity = open.toFixed(3);
      const moving = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 || Math.abs(tilt) > 0.05 || Math.abs(goal - open) > 0.002;
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!started) {
        started = true;
        x = tx;
        y = ty;
      }
      wake();
    };
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", wake);
    host.addEventListener("pointerenter", wake);
    return () => {
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", wake);
      host.removeEventListener("pointerenter", wake);
      cancelAnimationFrame(raf);
    };
  }, [fine, reduce]);

  return (
    <section className="relative mx-auto max-w-[1440px] px-[clamp(1.25rem,5vw,4rem)] pt-[clamp(5rem,12vh,9rem)]">
      <Micro rule className="mb-6">Where</Micro>
      <GlowingText lines={[`${COUNT_WORD[rows.length] ?? rows.length} markets,`, "one team in Lahore."]} className="text-[clamp(2.4rem,5.6vw,5rem)]" />

      <ul
        ref={list}
        // Only while a row is actually under the pointer. Held on the list, the gaps between rows had
        // the site cursor switched off with no flag to replace it, so the pointer vanished entirely.
        data-cursor={over && fine && !reduce ? "hidden" : undefined}
        onPointerLeave={() => setOver(null)}
        className="mt-[clamp(2.5rem,6vh,4rem)] border-t border-white/10"
      >
        {rows.map(({ market, count, top }, i) => (
          <li key={market}>
            <button
              type="button"
              onPointerEnter={() => enter(market)}
              onPointerLeave={() => leave(market)}
              onClick={() => {
                // The page is about to travel to the ledger, leaving this row behind under a pointer
                // that has not moved, so drop the hover here rather than waiting for an event that
                // will not arrive.
                setOver(null);
                onPick(market);
                const el = document.getElementById("ledger");
                if (el) lenis?.scrollTo(el, { offset: -40 });
              }}
              // A button carries cursor: default in the browser's own stylesheet, and a declared value
              // beats an inherited one, so the site's cursor: none on the body never reached these rows
              // and the system arrow sat next to the flag.
              className="group relative grid w-full cursor-none grid-cols-[auto_1fr_auto] items-center gap-x-[clamp(0.75rem,2vw,1.75rem)] border-b border-white/10 py-[clamp(0.75rem,1.8vh,1.25rem)] text-left outline-none"
            >
              <span aria-hidden className="pointer-events-none absolute inset-x-0 inset-y-px -z-10 origin-left scale-x-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.05),transparent_60%)] transition-transform duration-[700ms] ease-[cubic-bezier(.16,1,.3,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-x-100 group-focus-visible:scale-x-100" />

              <Micro className="w-7 justify-center text-white/25 transition-colors duration-500 group-hover:text-[#22d8ff]/80">
                {String(i + 1).padStart(2, "0")}
              </Micro>

              <Name name={MARKETS[market].list} />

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

      {fine && !reduce && (
        <div ref={puck} aria-hidden className="pointer-events-none fixed left-0 top-0 z-50 will-change-transform">
          <div ref={plate} className="origin-center opacity-0 will-change-transform">
            <div className="relative rounded-[13px] border border-white/30 bg-[rgba(10,14,30,0.66)] p-[5px] shadow-[0_18px_38px_-14px_rgba(0,0,0,0.95),0_0_22px_-8px_rgba(123,97,255,0.55),inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-[14px] backdrop-saturate-[1.7]">
              {/* The flags ride a column: the one leaving goes up, the one arriving comes from below. */}
              <div className="relative h-[1.73rem] w-[2.6rem] overflow-hidden rounded-[8px] ring-1 ring-inset ring-white/20">
                {rows.map(({ market }) => (
                  <span
                    key={market}
                    className={cn(
                      "absolute inset-0 transition-[translate,opacity] duration-[460ms] ease-[cubic-bezier(.16,1,.3,1)] will-change-[translate,opacity] [&_svg]:h-full [&_svg]:w-full",
                      face.cur === market
                        ? "translate-y-0 opacity-100"
                        : face.prev === market
                          ? "-translate-y-[115%] opacity-0"
                          : "translate-y-[115%] opacity-0",
                    )}
                  >
                    {FLAGS[market]}
                  </span>
                ))}
                {/* Re-keyed on the market, so the light crosses the flag again each time one arrives. */}
                <span key={face.cur ?? "none"} aria-hidden className="absolute inset-0 animate-[sheen_620ms_cubic-bezier(.16,1,.3,1)_both] bg-[linear-gradient(118deg,transparent_34%,rgba(255,255,255,0.45)_47%,transparent_60%)]" />
                <span aria-hidden className="absolute inset-0 rounded-[8px] shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]" />
              </div>
              <div className="relative mt-[4px] h-[0.62rem] overflow-hidden">
                {rows.map(({ market }) => (
                  <span
                    key={market}
                    className={cn(
                      "absolute inset-x-0 block text-center font-footer-text text-[0.5rem] font-semibold uppercase leading-[0.62rem] tracking-[0.26em] text-white/80 transition-[translate,opacity] duration-[460ms] ease-[cubic-bezier(.16,1,.3,1)]",
                      face.cur === market ? "translate-y-0 opacity-100" : face.prev === market ? "-translate-y-full opacity-0" : "translate-y-full opacity-0",
                    )}
                  >
                    {MARKETS[market].short}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/** Outline and fill from one set of characters, so the two layers sit exactly on top of each other. */
function Name({ name }: { name: string }) {
  const chars = Array.from(name);
  const n = chars.length;
  const span = (ch: string, i: number, fill: boolean) => (
    <span
      key={`${ch}-${i}`}
      className={
        fill
          ? "inline-block translate-y-[105%] opacity-0 transition-[translate,opacity] duration-[520ms] ease-[cubic-bezier(.16,1,.3,1)] will-change-[translate,opacity] [transition-delay:var(--dout)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover:[transition-delay:var(--din)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:duration-[620ms] group-focus-visible:translate-y-0 group-focus-visible:opacity-100 [@media(pointer:coarse)]:translate-y-0 [@media(pointer:coarse)]:opacity-100"
          : "inline-block"
      }
      style={fill ? ({ "--din": `${i * IN_STEP}ms`, "--dout": `${(n - 1 - i) * OUT_STEP}ms` } as CSSProperties) : undefined}
    >
      {ch === " " ? " " : ch}
    </span>
  );

  return (
    <span className="relative block overflow-hidden whitespace-nowrap pb-[0.08em] font-footer-display text-[clamp(1.65rem,7.4vw,6.4rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
      <span aria-hidden className="block text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.26)]">
        {chars.map((ch, i) => span(ch, i, false))}
      </span>
      <span aria-hidden className="absolute inset-0 block text-white">
        {chars.map((ch, i) => span(ch, i, true))}
      </span>
      <span className="sr-only">{name}</span>
    </span>
  );
}
