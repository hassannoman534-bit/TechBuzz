"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { MarketCard } from "@/components/ui/market-card";
import { useScrollLock } from "@/hooks/useScrollLock";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { cn } from "@/lib/utils";
import { BY_LINE, MARKETS, type Result, type Tone } from "./results.config";
import { peerSeries, type PeerSeries } from "./peers";
import { CountUp } from "./count-up";
import { NAV_GLASS } from "./glass";
import { Micro } from "./micro";

const ACCENT: Record<Tone, string> = {
  ion: "#22a8ff",
  violet: "#6d62ff",
  aurora: "#1fc79a",
  gold: "#c89a4a",
};
/**
 * The card measures its own text on a 2D canvas, and `ctx.font` cannot read a CSS variable: given
 * one it silently keeps the previous font, every advance comes back wrong and the digits overlap.
 * So the variable is resolved to the real family name once, here.
 */
function cardFont(): string {
  const fallback = '"Helvetica Neue", Arial, sans-serif';
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-inter-tight").trim();
  return v ? `${v}, ${fallback}` : fallback;
}
const EASE = [0.16, 1, 0.3, 1] as const;

type ResultsDetailProps = {
  result: Result | null;
  list: Result[];
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
};

/**
 * One result, opened over the page. It is sized to be read without scrolling: the comparison card
 * on the left, the record on the right, and nothing below the fold on a laptop. Esc closes it,
 * the arrow keys walk the list, and focus returns to whatever opened it.
 */
export function ResultsDetail({ result, list, onClose, onStep }: ResultsDetailProps) {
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
      if (e.key === "ArrowRight" && !(e.target as HTMLElement)?.closest?.("[role=slider]")) onStep(1);
      if (e.key === "ArrowLeft" && !(e.target as HTMLElement)?.closest?.("[role=slider]")) onStep(-1);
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
        <motion.div key="detail" className="fixed inset-0 z-[60] grid place-items-center px-3 py-3" role="dialog" aria-modal="true" aria-label={`${result.client}, ${result.headline.value} ${result.headline.label}`}>
          <motion.button
            type="button"
            aria-label="Close"
            tabIndex={-1}
            className="absolute inset-0 cursor-default bg-[rgba(3,7,18,0.74)] backdrop-blur-[2px]"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.32 } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          />
          <motion.div
            data-lenis-prevent
            className="relative max-h-[94svh] w-[min(1060px,96vw)] overflow-y-auto overscroll-contain rounded-[28px] border border-white/10 bg-[rgba(8,12,24,0.88)] p-[clamp(1.1rem,2.2vw,1.9rem)] shadow-[0_50px_120px_-40px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 26, scale: 0.975 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.46, ease: EASE } }}
            exit={{ opacity: 0, y: reduce ? 0 : 14, scale: reduce ? 1 : 0.985, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
          >
            <DetailBody key={result.id} result={result} index={index} total={list.length} closeRef={closeRef} onClose={onClose} onStep={onStep} />
          </motion.div>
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

function DetailBody({ result: r, index, total, closeRef, onClose, onStep }: BodyProps) {
  const series = useMemo(() => peerSeries(r), [r]);
  const accent = ACCENT[r.tone ?? "ion"];
  const round = cn(NAV_GLASS, "grid h-9 w-9 place-items-center rounded-full text-white/75 transition-[transform,background-color,color] duration-200 hover:bg-white/10 hover:text-white active:scale-95");

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.3, delay: 0.06 } }}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Micro className="mb-2">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")} · {r.channel} · {r.market ? MARKETS[r.market].name : ""}
          </Micro>
          <h3 className="truncate font-footer-display text-[clamp(1.5rem,3.2vw,2.1rem)] font-medium tracking-[-0.03em] text-white">{r.client}</h3>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button type="button" aria-label="Previous result" className={round} onClick={() => onStep(-1)}><ArrowLeft size={15} /></button>
          <button type="button" aria-label="Next result" className={round} onClick={() => onStep(1)}><ArrowRight size={15} /></button>
          <button ref={closeRef} type="button" aria-label="Close" className={round} onClick={onClose}><X size={15} /></button>
        </div>
      </div>

      <div className="mt-[clamp(1rem,2vw,1.5rem)] grid items-start gap-[clamp(1rem,2vw,1.6rem)] lg:grid-cols-[1.32fr_1fr]">
        <div>
          {series ? (
            <>
              <CardFrame accent={accent} title={series.title} series={series} figure={r.headline.value} />
              <p className="mt-3 font-footer-text text-[0.78rem] leading-[1.5] text-white/45">
                Marked against {series.shown} accounts of ours measured the same way, lowest to highest, on a
                compressed scale so every one of them is visible.
              </p>
            </>
          ) : (
            <FigurePanel result={r} accent={accent} />
          )}
        </div>

        <div className="flex flex-col">
          <p className="font-footer-text text-[0.95rem] leading-[1.55] text-white/70">{r.summary}</p>

          <ul className="mt-5 grid grid-cols-2 gap-2">
            {r.metrics.slice(0, 4).map((m) => (
              <li key={m.label} className="rounded-[16px] border border-white/[0.07] bg-white/[0.02] px-3.5 py-3">
                <p className="font-footer-display text-[1.3rem] font-semibold leading-none tracking-[-0.02em] text-white">
                  <CountUp value={m.value} duration={0.9} />
                </p>
                <p className="mt-1.5 font-footer-text text-[0.74rem] leading-[1.3] text-white/50">{m.label}</p>
              </li>
            ))}
          </ul>

          <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-2 border-t border-white/10 pt-4 font-footer-text text-[0.82rem]">
            <dt className="text-white/40">Period</dt>
            <dd className="text-white/75">{r.period}</dd>
            <dt className="text-white/40">Industry</dt>
            <dd className="text-white/75">{r.industry}</dd>
            <dt className="text-white/40">Run by</dt>
            <dd className="text-white/75">{BY_LINE[r.by]}</dd>
          </dl>

          {r.caseStudy && (
            <Link href={r.caseStudy} className={cn(NAV_GLASS, "mt-5 inline-flex w-fit items-center gap-2 rounded-full px-4 py-2.5 font-footer-text text-[0.85rem] text-white transition-transform duration-200 hover:-translate-y-0.5")}>
              Read the case study <ArrowUpRight size={15} />
            </Link>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/** Sizes the Market Card to the column: it is drawn in card units, so it needs real pixels. */
function CardFrame({ accent, title, series, figure }: { accent: string; title: string; series: PeerSeries; figure: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [font] = useState(cardFont);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setW(Math.round(el.clientWidth));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} className="w-full" style={{ height: w ? Math.round(w * 0.47) : undefined, minHeight: w ? undefined : 190 }}>
      {w > 0 && (
        <MarketCard
          data={series.data}
          deltaValues={series.real}
          value={figure}
          index={series.index}
          interactive={false}
          label={title}
          deltaLabel="on the account below it."
          deltaMode="previous"
          accent={accent}
          cardColor="#0a0f1c"
          background="transparent"
          grid={false}
          menu={false}
          fill={0.99}
          font={font}
          style={{ width: "100%", height: "100%", minHeight: 0 }}
        />
      )}
    </div>
  );
}

/** For a result with too few comparable accounts to plot: the figure, lit the same way. */
function FigurePanel({ result: r, accent }: { result: Result; accent: string }) {
  return (
    <div
      className="relative overflow-hidden rounded-[24px] border border-white/10 px-[clamp(1.1rem,2.4vw,1.9rem)] py-[clamp(1.4rem,3vw,2.2rem)]"
      style={{ background: `radial-gradient(120% 120% at 0% 100%, ${accent}2e, transparent 62%), #0a0f1c` }}
    >
      <Micro>{r.headline.label}</Micro>
      <p className="mt-4 font-footer-display text-[clamp(3rem,7vw,4.6rem)] font-semibold leading-[0.92] tracking-[-0.05em] text-white">
        <CountUp value={r.headline.value} duration={1.1} />
      </p>
      <p className="mt-4 font-footer-text text-[0.78rem] leading-[1.5] text-white/45">{r.period}</p>
    </div>
  );
}
