"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { useScrollLock } from "@/hooks/useScrollLock";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { cn } from "@/lib/utils";
import { BY_LINE, MARKETS, type Result } from "./results.config";
import { CountUp } from "./count-up";
import { NAV_GLASS } from "./glass";

const TONE_TEXT: Record<string, string> = {
  ion: "from-[#9befff] to-[#5b7cff]",
  violet: "from-[#b4a6ff] to-[#22d8ff]",
  aurora: "from-[#9dffdf] to-[#22d8ff]",
  gold: "from-[#f6e7c6] to-[#c8963e]",
};

type ResultsDrawerProps = {
  result: Result | null;
  list: Result[];
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
};

/**
 * One result in full. A glass sheet from the right on desktop, from the bottom on phones.
 * Opens in 420ms, closes in 220ms. Esc closes, arrow keys walk the list, focus returns to
 * whatever opened it. Page scroll is frozen through the shared lock while it is open.
 */
export function ResultsDrawer({ result, list, onClose, onStep }: ResultsDrawerProps) {
  const open = result !== null;
  const reduce = useReducedMotionSafe();
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onStep(1);
      if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      returnTo.current?.focus?.({ preventScroll: true });
    };
  }, [open, onClose, onStep]);

  const index = result ? list.findIndex((r) => r.id === result.id) : -1;

  return (
    <AnimatePresence>
      {result && (
        <motion.div
          key="drawer"
          className="fixed inset-0 z-[60]"
          role="dialog"
          aria-modal="true"
          aria-label={`${result.client} result`}
          initial={{ opacity: 1 }}
          exit={{ opacity: 1, transition: { duration: 0.22 } }}
        >
          <motion.button
            type="button"
            aria-label="Close"
            tabIndex={-1}
            className="absolute inset-0 cursor-default bg-[rgba(3,7,18,0.72)]"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.42 } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          />
          <motion.aside
            data-lenis-prevent
            className={cn(
              "absolute overflow-y-auto overscroll-contain border-white/10 bg-[rgba(7,11,22,0.86)] text-white backdrop-blur-xl",
              "inset-x-0 bottom-0 max-h-[88svh] rounded-t-[28px] border-t",
              "md:inset-y-3 md:right-3 md:left-auto md:max-h-none md:w-[min(560px,calc(100vw-1.5rem))] md:rounded-[28px] md:border",
            )}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 0, y: 40 }}
            animate={{ opacity: 1, x: 0, y: 0, transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] } }}
            exit={{ opacity: 0, y: reduce ? 0 : 24, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
          >
            <DrawerBody
              key={result.id}
              result={result}
              index={index}
              total={list.length}
              closeRef={closeRef}
              onClose={onClose}
              onStep={onStep}
            />
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

type BodyProps = {
  result: Result;
  index: number;
  total: number;
  closeRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
};

function DrawerBody({ result: r, index, total, closeRef, onClose, onStep }: BodyProps) {
  const tone = TONE_TEXT[r.tone ?? "ion"];
  const roundBtn = cn(
    NAV_GLASS,
    "grid h-10 w-10 place-items-center rounded-full text-white/80 transition-[transform,background-color] duration-200 hover:bg-white/10 active:scale-95",
  );

  return (
    <motion.div
      className="flex min-h-full flex-col px-[clamp(1.25rem,4vw,2.5rem)] pb-8 pt-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } }}
    >
      <div className="flex items-center justify-between">
        <p className="font-footer-text text-[0.72rem] uppercase tracking-[0.22em] text-white/45">
          {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </p>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous result" className={roundBtn} onClick={() => onStep(-1)}>
            <ArrowLeft size={16} />
          </button>
          <button type="button" aria-label="Next result" className={roundBtn} onClick={() => onStep(1)}>
            <ArrowRight size={16} />
          </button>
          <button ref={closeRef} type="button" aria-label="Close" className={roundBtn} onClick={onClose}>
            <X size={16} />
          </button>
        </div>
      </div>

      <p className="mt-10 font-footer-text text-[0.75rem] uppercase tracking-[0.2em] text-white/50">
        {r.channel} · {r.place}
      </p>
      <h3 className="mt-3 font-footer-display text-[clamp(2.2rem,5vw,3.4rem)] font-medium leading-[1] tracking-[-0.04em] text-white">
        {r.client}
      </h3>
      <p className="mt-4 max-w-[44ch] font-footer-text text-[1rem] leading-[1.55] text-white/65">{r.summary}</p>

      <div className="mt-9 rounded-[22px] border border-white/10 bg-white/[0.025] p-6">
        <p className={cn("bg-gradient-to-b bg-clip-text font-footer-display text-[clamp(3.4rem,9vw,5.6rem)] font-semibold leading-[0.95] tracking-[-0.05em] text-transparent", tone)}>
          <CountUp value={r.headline.value} duration={1.2} />
        </p>
        <p className="mt-3 font-footer-text text-[0.95rem] text-white/70">{r.headline.label}</p>
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-3">
        {r.metrics.map((m) => (
          <li key={m.label} className="rounded-[18px] border border-white/[0.08] bg-white/[0.02] p-4">
            <p className="font-footer-display text-[1.45rem] font-semibold tracking-[-0.02em] text-white">
              <CountUp value={m.value} duration={1} />
            </p>
            <p className="mt-1 font-footer-text text-[0.8rem] leading-[1.35] text-white/55">{m.label}</p>
          </li>
        ))}
      </ul>

      <dl className="mt-8 grid grid-cols-[7.5rem_1fr] gap-y-3 border-t border-white/10 pt-6 font-footer-text text-[0.88rem]">
        <dt className="text-white/40">Period</dt>
        <dd className="text-white/80">{r.period}</dd>
        <dt className="text-white/40">Market</dt>
        <dd className="text-white/80">{r.market ? MARKETS[r.market].name : ""}</dd>
        <dt className="text-white/40">Industry</dt>
        <dd className="text-white/80">{r.industry}</dd>
        <dt className="text-white/40">Run by</dt>
        <dd className="text-white/80">{BY_LINE[r.by]}</dd>
      </dl>

      {r.caseStudy && (
        <Link
          href={r.caseStudy}
          className={cn(NAV_GLASS, "mt-8 inline-flex w-fit items-center gap-2 rounded-full px-5 py-3 font-footer-text text-[0.9rem] text-white transition-transform duration-200 hover:-translate-y-0.5")}
        >
          Read the case study <ArrowUpRight size={16} />
        </Link>
      )}
    </motion.div>
  );
}
