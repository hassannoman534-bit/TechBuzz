"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";

const EASE = [0.22, 1, 0.36, 1] as const;

type RiseWordsProps = {
  lines: string[];
  as?: "h1" | "h2";
  className?: string;
  /** Lines from this index on get the spectrum gradient. */
  accentFrom?: number;
  /** Play on mount (hero) or when scrolled into view. */
  trigger?: "mount" | "view";
  delay?: number;
};

/**
 * The site's heading entrance (same as PageHero): each line is a mask, its words rise out of
 * it with a small tilt that settles. Transform only, one screen-reader copy of the text.
 */
export function RiseWords({ lines, as = "h2", className, accentFrom, trigger = "view", delay = 0 }: RiseWordsProps) {
  const reduce = useReducedMotionSafe();
  const Tag = as;
  // Watch the heading, not the words: a word starts below its line's mask, fully clipped, so an
  // observer on the word itself never sees it intersect.
  const ref = useRef<HTMLHeadingElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const play = trigger === "mount" || seen;
  const shown = { y: "0%", rotate: 0 };
  const hidden = { y: "112%", rotate: 4 };

  return (
    <Tag ref={ref} className={cn("font-footer-display font-medium leading-[1.02] tracking-[-0.045em]", className)}>
      <span className="sr-only">{lines.join(" ")}</span>
      {lines.map((line, l) => {
        const words = line.split(" ");
        return (
          <span key={`${line}-${l}`} aria-hidden className="-mb-[0.12em] block overflow-hidden pb-[0.12em]">
            {words.map((word, w) => (
              <span key={`${word}-${w}`}>
                <motion.span
                  className={cn(
                    "inline-block will-change-transform",
                    accentFrom !== undefined && l >= accentFrom && "text-spectrum",
                  )}
                  style={{ transformOrigin: "0% 100%" }}
                  initial={reduce ? false : hidden}
                  animate={play || reduce ? shown : hidden}
                  transition={{ duration: 1.3, ease: EASE, delay: delay + l * 0.14 + w * 0.05 }}
                >
                  {word}
                </motion.span>
                {w < words.length - 1 && " "}
              </span>
            ))}
          </span>
        );
      })}
    </Tag>
  );
}
