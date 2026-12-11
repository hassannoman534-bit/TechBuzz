"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { GlowingText } from "@/components/ui/glowing-text";

export type PageHeroContent = {
  /**
   * Small line above the heading. Only for information the heading does not
   * already carry, such as a case study's services. Never the page's own name:
   * the navbar has just said it, and a label that repeats it is the commonest
   * tell of a templated page.
   */
  eyebrow?: string;
  /** The heading, one string per line (2 lines reads best) */
  lines: string[];
  /**
   * Lines, by index, set in the accent face. Defaults to the last line when
   * there are two or more: plain bold Outfit over Instrument Serif italic.
   */
  accentLines?: number[];
  /** One liner under the heading. Leave out when the heading says enough. */
  sub?: string;
};

type PageHeroProps = {
  content: PageHeroContent;
  className?: string;
  /** Optional extra content under the one liner (a button, a link) */
  children?: ReactNode;
  /**
   * Replaces the built-in h1 entirely, for a page that renders its heading some
   * other way (the particle headline on /our-team). The replacement owns the
   * page's single heading element and its own screen-reader text, so the default
   * h1 is not rendered alongside it and `content.lines` goes unused.
   * Every other page leaves this unset and is unaffected.
   */
  heading?: ReactNode;
};

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Simple page opening: a big centred heading on two lines with a one liner under it.
 * Each line is a mask; its words rise out of it one after another with a slight tilt that
 * settles. The one liner follows softly once the heading has landed. Plays once on load,
 * transform and opacity only.
 */
export function PageHero({ content, className, children, heading }: PageHeroProps) {
  const reduce = useReducedMotionSafe();
  const lineCount = content.lines.length;
  const subDelay = 0.55 + lineCount * 0.14;
  const accentLines = content.accentLines ?? (lineCount > 1 ? [lineCount - 1] : []);

  return (
    <section
      className={cn(
        "relative flex min-h-[max(30rem,72svh)] md:min-h-[clamp(30rem,82svh,58rem)] items-center justify-center overflow-hidden bg-[#030712] px-[clamp(1.25rem,6vw,8rem)] pb-[clamp(3rem,8vh,6rem)] pt-[clamp(7rem,16vh,10rem)] text-white",
        className,
      )}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_40%_at_50%_55%,rgb(123_97_255/0.09),transparent_70%)]" />

      <div
        className={cn(
          "relative mx-auto flex max-w-[min(100%,78rem)] flex-col items-center text-center",
          /* This column is a centred flex item, so without w-full it shrinks to its
             content — in practice to the 46ch sub-paragraph. A text heading wraps to
             fit that; a canvas heading cannot, and would rasterise into a box narrower
             than its own glyphs and clip them. */
          heading && "w-full",
        )}
      >
        {content.eyebrow && (
          <motion.p
            className="mb-[clamp(1rem,2.6vh,1.6rem)] text-[clamp(0.9rem,1vw,1rem)] text-white/50"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.1 }}
          >
            {content.eyebrow}
          </motion.p>
        )}

        {heading ?? (
          <GlowingText
            as="h1"
            trigger="mount"
            delay={0.18}
            lines={content.lines}
            accentLines={accentLines}
            centred
            /* Display leading, and the floor for it. The serif's ascenders reach
               0.75em above its baseline and Outfit's descenders 0.2em below its
               own, so at one shared size any leading under 0.95 lets a y in the
               first line touch a b in the second. 0.96 did exactly that on
               "Everything your / brand needs to grow". 1.03 leaves 0.08em. */
            leading={1.03}
            className="text-[clamp(2.9rem,12.5vw,5rem)] md:text-[clamp(3.75rem,7vw,8.5rem)]"
          />
        )}

        {content.sub && (
          <motion.p
            className="mt-[clamp(1.4rem,3.6vh,2.25rem)] max-w-[40ch] text-balance text-[clamp(1rem,1.15vw,1.2rem)] leading-[1.5] text-white/55"
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, ease: EASE, delay: subDelay }}
          >
            {content.sub}
          </motion.p>
        )}

        {children && (
          <motion.div
            className="mt-[clamp(1.75rem,4vh,2.75rem)]"
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, ease: EASE, delay: subDelay + 0.15 }}
          >
            {children}
          </motion.div>
        )}
      </div>
    </section>
  );
}
