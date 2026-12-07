"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { X } from "lucide-react";
import { useFinePointer } from "@/lib/use-fine-pointer";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { useScrollLock } from "@/hooks/useScrollLock";
import { beliefLetter, LETTER_TILT, PAPER } from "./belief-letter.config";
import { EASE } from "./ceo-message.config";
import { LetterPaper } from "./letter-paper";

/**
 * The belief letter, between the message stage and the sign off.
 *
 * The page reads idea, argument, object, signature. This is the object: the
 * sheet the message was transcribed from.
 *
 * It is plain HTML now. The sheet used to be a three.js plane with the letter
 * painted into a texture, held in place by an HTML stand-in until the texture
 * was ready, then opened through a 150svh scroll runway with a sticky stage.
 * The stand-in and the sheet never matched in size, so the text visibly jumped
 * on the swap, and the first hover and the first open paid for a supersampled
 * texture upload and a full stage canvas. One sheet in the DOM has none of
 * those moments.
 *
 * Hover: the sheet leans toward the pointer and a sheen follows it. Spring
 * driven motion values, transform and opacity only, fine pointer only.
 * Click: a reader dialog with the same sheet drawn wider, the page locked
 * behind it, its own native scroll inside (Lenis skips it).
 */
export function BeliefLetter(): React.ReactElement {
  const reduce = useReducedMotionSafe();
  const fine = useFinePointer();
  const sectionRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inView = useInView(sectionRef, { once: true, margin: "-12% 0px" });
  const [open, setOpen] = useState(false);

  const tilt = fine && !reduce;

  // Pointer position over the sheet, -0.5 to 0.5 on each axis.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const hover = useMotionValue(0);
  const sx = useSpring(px, LETTER_TILT.spring);
  const sy = useSpring(py, LETTER_TILT.spring);
  const sh = useSpring(hover, LETTER_TILT.spring);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-LETTER_TILT.maxY, LETTER_TILT.maxY]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [LETTER_TILT.maxX, -LETTER_TILT.maxX]);
  const scale = useTransform(sh, [0, 1], [1, LETTER_TILT.hoverScale]);
  const sheenX = useTransform(sx, [-0.5, 0.5], ["-30%", "30%"]);
  const sheenY = useTransform(sy, [-0.5, 0.5], ["-20%", "20%"]);
  const sheenTransform = useMotionTemplate`translate3d(${sheenX}, ${sheenY}, 0)`;

  const onMove = useCallback(
    (e: PointerEvent<HTMLButtonElement>): void => {
      if (!tilt) return;
      const r = e.currentTarget.getBoundingClientRect();
      px.set((e.clientX - r.left) / r.width - 0.5);
      py.set((e.clientY - r.top) / r.height - 0.5);
    },
    [px, py, tilt],
  );
  const onEnter = useCallback((): void => {
    if (tilt) hover.set(1);
  }, [hover, tilt]);
  const onLeave = useCallback((): void => {
    px.set(0);
    py.set(0);
    hover.set(0);
  }, [hover, px, py]);

  const close = useCallback((): void => setOpen(false), []);

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 16 },
    animate: inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 },
    transition: reduce ? { duration: 0.01 } : { duration: 0.8, ease: EASE, delay },
  });

  return (
    <section
      ref={sectionRef}
      className="relative z-0 w-full bg-[#030712] px-[clamp(1.25rem,5vw,5.5rem)] pb-[clamp(2rem,5vh,4rem)] pt-[clamp(1.5rem,4.5vh,3.5rem)]"
      aria-labelledby="belief-letter-heading"
    >
      <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center text-center">
        <motion.span
          className="font-footer-text block text-[0.68rem] uppercase tracking-[0.3em] text-white/40"
          {...rise(0)}
        >
          {beliefLetter.eyebrow}
        </motion.span>

        <motion.h2
          id="belief-letter-heading"
          className="font-footer-display mt-3 text-[clamp(1.35rem,2.6vw,2.1rem)] font-medium tracking-[-0.02em] text-[#eef0f7]"
          {...rise(0.08)}
        >
          {beliefLetter.heading}
        </motion.h2>

        {/*
          The slot. Height first, width from the A4 ratio: the sheet is portrait,
          so height is the scarce dimension on a laptop. Inline sizes, not
          Tailwind arbitrary values, which have been dropped from this build.
        */}
        <motion.div
          className="relative mt-[clamp(0.9rem,2.2vh,1.5rem)]"
          style={{ height: "min(56svh, 32rem)", aspectRatio: "1 / 1.414", maxWidth: "86vw", perspective: LETTER_TILT.perspective }}
          {...rise(0.16)}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              opacity: reduce ? 0.4 : 0.6,
              background:
                "radial-gradient(60% 50% at 50% 52%, rgba(123,97,255,0.22), rgba(91,124,255,0.10) 45%, rgba(3,7,18,0) 72%)",
              transform: "scale(1.45)",
            }}
          />

          <motion.div
            className="relative h-full w-full"
            style={
              tilt
                ? { rotateX, rotateY, scale, rotateZ: LETTER_TILT.restZ, willChange: "transform" }
                : { rotateZ: LETTER_TILT.restZ }
            }
          >
            <LetterPaper
              className="h-full"
              style={{ boxShadow: "0 30px 70px -22px rgba(0,0,0,0.8), 0 2px 0 rgba(255,255,255,0.12) inset" }}
            />
            {tilt && (
              <motion.span
                aria-hidden
                className="pointer-events-none absolute -inset-[20%] block"
                style={{
                  opacity: sh,
                  transform: sheenTransform,
                  background:
                    "radial-gradient(38% 30% at 50% 50%, rgba(255,255,255,0.32), rgba(255,255,255,0) 70%)",
                  mixBlendMode: "soft-light",
                }}
              />
            )}
          </motion.div>

          {/*
            The control. A sibling laid over the sheet rather than a wrapper, so
            the letter's text stays readable as text and the button has a short
            name of its own.
          */}
          <button
            ref={triggerRef}
            type="button"
            aria-label={beliefLetter.openLabel}
            aria-haspopup="dialog"
            aria-expanded={open}
            className="absolute inset-0 z-10 cursor-zoom-in rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            onPointerMove={onMove}
            onPointerEnter={onEnter}
            onPointerLeave={onLeave}
            onClick={() => {
              onLeave();
              setOpen(true);
            }}
          />
        </motion.div>

        <motion.span
          aria-hidden
          className="font-footer-text mt-[clamp(1.1rem,3vh,1.75rem)] block text-[0.66rem] uppercase tracking-[0.26em] text-white/35"
          {...rise(0.3)}
        >
          {fine ? beliefLetter.cue : beliefLetter.cueTouch}
        </motion.span>

        <span
          aria-hidden
          className="mx-auto mt-[clamp(1.25rem,3.5vh,2.5rem)] block h-px w-full max-w-md"
          style={{ background: `linear-gradient(90deg, rgba(3,7,18,0), ${PAPER.goldSoft}55, rgba(3,7,18,0))` }}
        />
      </div>

      <LetterReader open={open} onClose={close} returnFocus={triggerRef} reduce={reduce} />
    </section>
  );
}

const subscribeNoop = (): (() => void) => () => {};

type LetterReaderProps = {
  open: boolean;
  onClose: () => void;
  returnFocus: React.RefObject<HTMLButtonElement | null>;
  reduce: boolean;
};

/**
 * The letter at reading size. Portalled to <body>: the section's ancestors
 * carry transforms, and a fixed element inside a transformed one is fixed to
 * that ancestor, not to the screen.
 */
function LetterReader({ open, onClose, returnFocus, reduce }: LetterReaderProps): React.ReactElement | null {
  // False on the server and on the hydration pass, true after: document.body
  // only exists on the client. No setState in an effect.
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const trigger = returnFocus.current;
    return () => {
      window.removeEventListener("keydown", onKey);
      trigger?.focus({ preventScroll: true });
    };
  }, [onClose, open, returnFocus]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="letter-reader"
          role="dialog"
          aria-modal="true"
          aria-labelledby="belief-letter-heading"
          data-lenis-prevent
          className="fixed inset-0 z-[80] overflow-y-auto overscroll-contain bg-[#030712]/90"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0.01 : 0.35, ease: EASE }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <button
            ref={closeRef}
            type="button"
            aria-label={beliefLetter.closeLabel}
            onClick={onClose}
            className="fixed right-[clamp(1rem,3vw,2rem)] top-[clamp(1rem,3vw,2rem)] z-10 grid size-11 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 outline-none transition-colors hover:border-white/30 hover:text-white focus-visible:ring-2 focus-visible:ring-white/50"
          >
            <X aria-hidden className="size-5" strokeWidth={1.6} />
          </button>

          <div
            className="flex min-h-full flex-col items-center justify-center px-[clamp(1rem,4vw,3rem)] py-[clamp(4.5rem,10vh,6.5rem)]"
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}
          >
            <motion.div
              className="w-full"
              // Whole sheet on screen: capped by width and by what the viewport height
              // allows at A4, so there is nothing to scroll on any normal window.
              style={{ maxWidth: "min(40rem, 92vw, calc((100svh - 8rem) / 1.414))" }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: reduce ? 0.01 : 0.55, ease: EASE }}
            >
              <LetterPaper style={{ boxShadow: "0 40px 90px -30px rgba(0,0,0,0.9)" }} />
            </motion.div>
            <span
              aria-hidden
              className="font-footer-text mt-6 block text-[0.66rem] uppercase tracking-[0.26em] text-white/35"
            >
              {beliefLetter.cueRead}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
