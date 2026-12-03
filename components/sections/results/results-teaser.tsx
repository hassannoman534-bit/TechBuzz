"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { GlassButton } from "@/components/ui/GlassButton";
import { TEASER } from "./results.config";
import { CountUp } from "./count-up";
import { RiseWords } from "./rise-words";

/**
 * Homepage proof strip: four named results, each a door into /results. Cards are staggered
 * vertically for an off-grid rhythm; hover lifts and lights the border on fine pointers only.
 */
export function ResultsTeaser({ className }: { className?: string }) {
  const reduce = useReducedMotionSafe();

  return (
    <section className={cn("relative mx-auto max-w-[1440px] px-[clamp(1.25rem,5vw,4rem)] py-[clamp(5rem,12vh,9rem)]", className)}>
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div>
          <p className="mb-5 font-footer-text text-[0.72rem] uppercase tracking-[0.22em] text-white/45">( Results )</p>
          <RiseWords lines={["Numbers from", "real accounts."]} accentFrom={1} className="text-[clamp(2.4rem,5.6vw,5rem)] text-white" />
        </div>
        <GlassButton href="/results" variant="outline" size="md" trailingIcon={<ArrowRight size={16} />}>
          See every result
        </GlassButton>
      </div>

      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TEASER.map((t, i) => (
          <motion.li
            key={t.who}
            className={cn(i % 2 === 1 && "lg:translate-y-10")}
            initial={reduce ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -10% 0px" }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: i * 0.08 }}
          >
            <Link
              href={i === 3 ? "/results?m=local" : "/results"}
              className="group relative flex h-full min-h-[15rem] flex-col justify-between overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.02] p-6 transition-[transform,border-color] duration-300 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-1 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#22d8ff]/35"
            >
              <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[radial-gradient(closest-side,rgba(34,216,255,0.16),transparent)] opacity-60 transition-opacity duration-500 group-hover:opacity-100" />
              <span className="flex items-start justify-between font-footer-text text-[0.72rem] uppercase tracking-[0.2em] text-white/40">
                {String(i + 1).padStart(2, "0")}
                <ArrowUpRight size={16} className="text-white/30 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
              </span>
              <span>
                <span className="block font-footer-display text-[clamp(2.4rem,4vw,3.4rem)] font-semibold leading-none tracking-[-0.045em] text-white">
                  <CountUp value={t.value} />
                </span>
                <span className="mt-3 block font-footer-text text-[0.95rem] text-white/70">{t.label}</span>
                <span className="mt-1 block font-footer-text text-[0.8rem] text-white/40">{t.who}</span>
              </span>
            </Link>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
