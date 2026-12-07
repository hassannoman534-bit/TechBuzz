"use client";

import { useMemo, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { Review } from "./reviews-rail.config";

type ReviewQuoteProps = {
  review: Review;
  /** Source link for the blockquote's cite attribute. */
  cite: string;
  reduce: boolean;
  className?: string;
};

type Word = { text: string; lit: boolean };

/** Whole cascade spread, in seconds, whatever the length of the review. */
const SPREAD = 0.45;
/** Per word step never exceeds this, so a short review still reads as a cascade, not a pop. */
const MAX_STEP = 0.028;

/**
 * Splits the quote into words and marks the ones inside `pull`.
 *
 * `pull` is a sentence lifted verbatim out of `quote` (see the config rules),
 * so it is found as a case-insensitive substring: the badge capitalises the
 * first letter of a sentence that starts mid-quote. If it is not found the
 * quote simply renders without a lit sentence.
 */
function splitQuote(quote: string, pull: string): Word[] {
  const start = quote.toLowerCase().indexOf(pull.toLowerCase());
  const end = start < 0 ? -1 : start + pull.length;
  const words: Word[] = [];
  const re = /\S+/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(quote)) !== null) {
    const from = match.index;
    words.push({ text: match[0], lit: start >= 0 && from >= start && from < end });
  }
  return words;
}

/**
 * The full review under the rail.
 *
 * Masked word pull-up: each word rises out of its own slot, staggered, with the
 * sentence that is printed on the badge lit brighter so the card and the text
 * read as one piece. Runs as a CSS keyframe on transform and opacity, so it
 * stays on the compositor and costs no React work per frame. The cascade is
 * capped at SPREAD seconds in total, because the editorial 60 to 80ms step is
 * meant for a headline, and a 70 word review at that step takes five seconds.
 *
 * Remounted per review by its key, which restarts the keyframes. The visible
 * words are aria-hidden and the full quote sits in an sr-only span, the same
 * pattern as components/ui/glowing-text.tsx.
 */
export function ReviewQuote({ review, cite, reduce, className }: ReviewQuoteProps): React.ReactElement {
  const words = useMemo(() => splitQuote(review.quote, review.pull), [review.quote, review.pull]);
  const step = Math.min(MAX_STEP, SPREAD / Math.max(1, words.length));

  return (
    <blockquote
      cite={cite}
      className={cn(
        "font-footer-text text-balance text-[clamp(0.95rem,1.15vw,1.08rem)] leading-relaxed text-white/60",
        className,
      )}
    >
      <span className="sr-only">{review.quote}</span>
      <span aria-hidden>
        {words.map((word, i) => (
          <span key={i}>
            <span className="review-word">
              <span
                className={cn("review-word-inner", word.lit && "text-white")}
                style={reduce ? undefined : ({ "--i": i, "--step": `${step}s` } as CSSProperties)}
                data-still={reduce || undefined}
              >
                {word.text}
              </span>
            </span>
            {i < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </blockquote>
  );
}

export default ReviewQuote;
