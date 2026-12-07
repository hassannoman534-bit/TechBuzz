"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { useLenis } from "lenis/react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { useScrollLock } from "@/hooks/useScrollLock";
import { ceoMessage, EASE } from "./ceo-message.config";
import "./logo-intro.css";

type LogoIntroProps = {
  /** Mount the hero's own WebGL behind the still opaque plate. */
  onPrewarm: () => void;
  /** Start the plate leaving. */
  onDone: () => void;
};

const { intro } = ceoMessage;

/**
 * Phase 1: the mark on the page's own dark, then the hand over.
 *
 * ── Why this replaced the glass reveal ──────────────────────────────────────
 *
 * The glass reveal was a WebGL shader that had to build a distance field of
 * the logo before it could draw. Until it was ready a still logo held the
 * screen, then the canvas faded in over it, then it was dropped back to the
 * still logo. That is three phases and two swaps on a light pool, and the
 * visitor saw all of them: a stuttering still mark, the glass, a blink. It
 * also held a WebGL context at the moment the hero word asked for its own, on
 * a page already close to the browser's budget.
 *
 * ── What it is now ──────────────────────────────────────────────────────────
 *
 * One image, CSS keyframes, no canvas. The mark rises in, a single band of
 * light crosses it, a hairline draws under it, and the plate leaves. The
 * keyframes start on the first painted frame, before React has hydrated, so
 * the entrance is smooth even while the page is still compiling or booting:
 * nothing here waits for JavaScript to start moving. Transform and opacity
 * only, so it all runs on the compositor.
 *
 * The hold is counted from the mark's own animation clock, not from mount, so
 * a slow hydration shortens the remaining wait instead of stacking on top of
 * it. Then the hero builds behind the still opaque plate (prewarmMs), and only
 * then does anything move.
 */
export function LogoIntro({ onPrewarm, onDone }: LogoIntroProps): React.ReactElement {
  const reduce = useReducedMotionSafe();
  const lenis = useLenis();
  const markRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hold = reduce ? intro.reducedHoldMs : intro.holdMs;
    const clock = markRef.current?.getAnimations?.()[0]?.currentTime;
    const elapsed = typeof clock === "number" ? clock : 0;
    let leave = 0;
    const warm = window.setTimeout(() => {
      onPrewarm();
      leave = window.setTimeout(onDone, intro.prewarmMs);
    }, Math.max(0, hold - elapsed));
    return () => {
      window.clearTimeout(warm);
      window.clearTimeout(leave);
    };
  }, [onDone, onPrewarm, reduce]);

  // Shared lock, held for as long as the plate is mounted. See useScrollLock.
  useScrollLock(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    lenis?.scrollTo(0, { immediate: true });
    return () => {
      // Measured while the body was locked, so the scroll driven stages below
      // need a fresh measurement before anything scrolls them.
      lenis?.resize();
      window.dispatchEvent(new Event("resize"));
    };
  }, [lenis]);

  const exit = intro.exitMs / 1000;

  return (
    <motion.div
      key="ceo-logo-intro"
      role="presentation"
      className="fixed inset-0 z-[70] grid place-items-center overflow-hidden bg-[#030712]"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0.3 : exit, ease: EASE, delay: reduce ? 0 : exit * 0.25 }}
    >
      {/* Brand light, static. Painted once. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: [
            "radial-gradient(55% 45% at 22% 24%, rgba(123,97,255,0.14), rgba(3,7,18,0) 70%)",
            "radial-gradient(50% 45% at 80% 78%, rgba(34,216,255,0.08), rgba(3,7,18,0) 72%)",
          ].join(","),
        }}
      />
      <div aria-hidden className="ceo-intro-glow pointer-events-none absolute left-1/2 top-1/2" />

      <motion.div
        className="relative flex flex-col items-center"
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10, scale: 1.02 }}
        transition={{ duration: reduce ? 0.2 : exit * 0.6, ease: EASE }}
      >
        <div ref={markRef} className="ceo-intro-mark relative" style={{ width: "clamp(12rem, 30vw, 24rem)" }}>
          <Image
            src={intro.logoSrc}
            alt={intro.logoAlt}
            width={intro.logoWidth}
            height={intro.logoHeight}
            loading="eager"
            fetchPriority="high"
            unoptimized
            draggable={false}
            className="block h-auto w-full select-none opacity-90"
          />
          {/*
            The band of light, clipped to the mark's own shape. Same file as
            the image above (unoptimized, so it is one request, not two).
          */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              maskImage: `url(${intro.logoSrc})`,
              WebkitMaskImage: `url(${intro.logoSrc})`,
              maskSize: "100% 100%",
              WebkitMaskSize: "100% 100%",
              maskRepeat: "no-repeat",
              WebkitMaskRepeat: "no-repeat",
            }}
          >
            <span className="ceo-intro-sheen absolute inset-y-0 -left-1/2 block w-full" />
          </div>
        </div>
        <span aria-hidden className="ceo-intro-rule mt-[clamp(1rem,2.2vh,1.5rem)] block h-px" />
      </motion.div>
    </motion.div>
  );
}
