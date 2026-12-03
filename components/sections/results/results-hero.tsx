"use client";

import { motion } from "framer-motion";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import type { Scope } from "./results.config";
import { CountUp } from "./count-up";
import { ResultsPeaks } from "./results-peaks";
import { RiseWords } from "./rise-words";

type ResultsHeroProps = {
  scope: Scope;
  onScope: (s: Scope) => void;
  stats: { value: string; label: string }[];
};

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Asymmetric opening: the heading and three live counts on the left, the two Peak Chart cards
 * stepped on the right. The counts and both chart lines follow the market switch.
 */
export function ResultsHero({ scope, onScope, stats }: ResultsHeroProps) {
  const reduce = useReducedMotionSafe();

  return (
    <section className="relative mx-auto grid min-h-svh max-w-[1440px] items-center gap-[clamp(3rem,6vw,5rem)] px-[clamp(1.25rem,5vw,4rem)] pb-[clamp(4rem,10vh,7rem)] pt-[clamp(7rem,16vh,10rem)] lg:grid-cols-[1fr_1.05fr]">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(40%_45%_at_75%_45%,rgb(79_142_247/0.14),transparent_70%),radial-gradient(30%_35%_at_10%_20%,rgb(123_97_255/0.08),transparent_70%)]" />

      <div>
        <motion.p
          className="mb-6 font-footer-text text-[0.72rem] uppercase tracking-[0.22em] text-white/45"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.1 }}
        >
          ( Results )
        </motion.p>
        <RiseWords
          as="h1"
          trigger="mount"
          delay={0.2}
          lines={["Numbers you", "can check."]}
          accentFrom={1}
          className="whitespace-nowrap text-[clamp(2.6rem,5.1vw,5.4rem)] text-white"
        />
        <motion.p
          className="mt-7 max-w-[44ch] font-footer-text text-[clamp(1rem,1.25vw,1.2rem)] leading-[1.55] text-white/60"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: EASE, delay: 0.75 }}
        >
          Paid media in Canada, Australia, the UK, the US, the Gulf and Pakistan, and restaurants grown with our partner
          FoodBuzz. Every figure is copied from the platform it was earned on.
        </motion.p>

        <motion.dl
          key={scope}
          className="mt-12 grid max-w-[34rem] grid-cols-3 gap-6 border-t border-white/10 pt-6"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.9 }}
        >
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="sr-only">{s.label}</dt>
              <dd className="font-footer-display text-[clamp(1.8rem,3vw,2.6rem)] font-semibold leading-none tracking-[-0.03em] text-white">
                <CountUp value={s.value} duration={1.1} />
              </dd>
              <dd aria-hidden className="mt-2 font-footer-text text-[0.8rem] leading-tight text-white/50">
                {s.label}
              </dd>
            </div>
          ))}
        </motion.dl>
      </div>

      <motion.div
        initial={reduce ? false : { opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease: EASE, delay: 0.45 }}
      >
        <ResultsPeaks scope={scope} onScope={onScope} />
      </motion.div>
    </section>
  );
}
