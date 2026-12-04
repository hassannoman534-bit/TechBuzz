"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { GlowingText } from "@/components/ui/glowing-text";
import { useFinePointer } from "@/lib/use-fine-pointer";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import type { Scope } from "./results.config";
import { CountUp } from "./count-up";
import { Micro } from "./micro";
import { ResultsPeaks } from "./results-peaks";
import { ScopeSwitch } from "./scope-switch";

type ResultsHeroProps = {
  scope: Scope;
  onScope: (s: Scope) => void;
  stats: { value: string; label: string }[];
};

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The opening. Three rows on one grid, so the eyebrow, the headline and the figures sit on shared
 * lines instead of floating: a header rule, the headline against the two live cards, and a footer
 * strip of counts. Everything is sized from the viewport, so the whole thing lands on one screen
 * at 1366 by 650 as well as on a 27 inch display, and the cards never push the headline off.
 */
export function ResultsHero({ scope, onScope, stats }: ResultsHeroProps) {
  const reduce = useReducedMotionSafe();
  const fine = useFinePointer();
  const stage = useRef<HTMLDivElement>(null);
  const drift = useRef<HTMLDivElement>(null);

  // The card column leans a few degrees toward the pointer. Written straight to the element.
  useEffect(() => {
    const el = stage.current;
    const target = drift.current;
    if (!el || !target || !fine || reduce) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const b = el.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width - 0.5;
        const y = (e.clientY - b.top) / b.height - 0.5;
        target.style.transform = `perspective(1600px) rotateY(${(x * 5).toFixed(2)}deg) rotateX(${(-y * 4).toFixed(2)}deg) translate3d(${(x * 10).toFixed(1)}px, ${(y * 8).toFixed(1)}px, 0)`;
      });
    };
    const reset = () => {
      target.style.transform = "";
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", reset);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", reset);
      cancelAnimationFrame(raf);
    };
  }, [fine, reduce]);

  return (
    <section ref={stage} className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(38%_42%_at_72%_38%,rgb(79_142_247/0.16),transparent_70%),radial-gradient(26%_30%_at_8%_12%,rgb(123_97_255/0.09),transparent_72%)]" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.055] [background-image:linear-gradient(90deg,#fff_1px,transparent_1px),linear-gradient(180deg,#fff_1px,transparent_1px)] [background-size:clamp(3rem,6vw,5.5rem)_clamp(3rem,6vw,5.5rem)] [mask-image:radial-gradient(70%_60%_at_60%_40%,#000,transparent_75%)]"
      />

      <div className="mx-auto grid min-h-svh max-w-[1440px] grid-rows-[auto_1fr_auto] gap-y-[clamp(1.25rem,3.5vh,2.5rem)] px-[clamp(1.25rem,5vw,4rem)] pb-[clamp(1.25rem,3vh,2rem)] pt-[clamp(5.5rem,12vh,8rem)]">
        <motion.div
          className="flex items-center justify-between gap-4 border-b border-white/10 pb-4"
          initial={reduce ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.05 }}
        >
          <Micro rule>Results</Micro>
          <ScopeSwitch scope={scope} onScope={onScope} />
        </motion.div>

        <div className="grid items-center gap-x-[clamp(2rem,5vw,4.5rem)] gap-y-[clamp(2rem,5vh,3.5rem)] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)]">
          <div className="max-w-[48rem]">
            <GlowingText
              as="h1"
              trigger="mount"
              delay={0.22}
              stagger={0.026}
              lines={["Numbers you", "can check."]}
              className="text-[clamp(2.3rem,4.5vw,5rem)]"
            />
            <motion.div
              aria-hidden
              className="mt-[clamp(1.5rem,3vh,2.25rem)] h-px origin-left bg-[linear-gradient(90deg,rgba(255,255,255,0.45),rgba(255,255,255,0.04))]"
              initial={reduce ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.4, ease: EASE, delay: 0.95 }}
            />
            <motion.p
              className="mt-[clamp(1.25rem,2.6vh,1.75rem)] max-w-[46ch] font-footer-text text-[clamp(0.95rem,1.15vw,1.12rem)] leading-[1.6] text-white/55"
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.1, ease: EASE, delay: 1.05 }}
            >
              Paid media in Canada, Australia, the UK, the US, the UAE, Saudi Arabia
              and Pakistan, and restaurants grown with our
              partner FoodBuzz. Every figure is copied from the platform it was earned on.
            </motion.p>
          </div>

          <motion.div
            ref={drift}
            className="w-full transition-transform duration-[600ms] ease-[cubic-bezier(.16,1,.3,1)] will-change-transform"
            initial={reduce ? false : { opacity: 0, y: 34 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, ease: EASE, delay: 0.5 }}
          >
            <ResultsPeaks scope={scope} onScope={onScope} />
          </motion.div>
        </div>

        <motion.div
          className="flex flex-wrap items-end justify-between gap-y-5 border-t border-white/10 pt-[clamp(0.875rem,1.9vh,1.4rem)]"
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 1.2 }}
        >
          <dl key={scope} className="flex flex-wrap items-end gap-x-[clamp(1.5rem,4vw,3.5rem)] gap-y-4">
            {stats.map((s) => (
              <div key={s.label} className="min-w-[7rem]">
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-footer-display text-[clamp(1.5rem,2.4vw,2.4rem)] font-semibold leading-none tracking-[-0.035em] text-white">
                  <CountUp value={s.value} duration={1.1} />
                </dd>
                <dd aria-hidden className="mt-2">
                  <Micro className="text-white/40">{s.label}</Micro>
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center gap-3">
            <Micro className="text-white/35">Scroll</Micro>
            <span aria-hidden className="relative block h-9 w-px overflow-hidden bg-white/10">
              <span className="absolute inset-x-0 top-0 h-3 bg-[#22d8ff] motion-safe:animate-[tb-drop_2.2s_cubic-bezier(.23,1,.32,1)_infinite]" />
            </span>
          </div>
          <style>{"@keyframes tb-drop{0%{transform:translateY(-100%);opacity:0}35%{opacity:1}100%{transform:translateY(300%);opacity:0}}"}</style>
        </motion.div>
      </div>
    </section>
  );
}
