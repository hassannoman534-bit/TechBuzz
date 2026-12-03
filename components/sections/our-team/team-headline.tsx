"use client";

import { useEffect, useState, type ElementType } from "react";
import { cn } from "@/lib/utils";
import { CanvasText } from "@/components/ui/canvas-text";
import { useResolvedFont } from "@/components/sections/ceo-message/use-resolved-font";

export type HeadlineLine = {
  text: string;
  /** particle fill; defaults to near-white */
  color?: string;
  /** pointer attraction for this line (0 = off) */
  magnetic?: number;
};

export type TeamHeadlineProps = {
  /** One CanvasText instance per line. Short lines sample denser — keep each under ~20 chars. */
  lines: HeadlineLine[];
  /** Full headline text for assistive tech and crawlers. */
  srText: string;
  as?: ElementType;
  className?: string;
};

const INK = "#f3f4f6";

/*
  Dots are deliberately larger than CanvasText's default: the component's 2800
  particle cap widens the sampling stride on long lines, and 2.2px closes the
  gaps so the glyphs read solid rather than as hollow outlines.
*/
const PARTICLE_SIZE = 2.2;
/** The scatter radius the intro ring spins at, as a share of the font size. */
const SCATTER_FACTOR = 0.55;
/** CanvasText floors scatter at 12 (safeScatter); mirrored so the maths agrees. */
const MIN_SCATTER = 12;
/** The line box the type wants, ascender to descender — the pre-draft-02 spacing. */
const LINE_BOX_FACTOR = 1.55;

type LineMetrics = {
  /** passed to CanvasText; also what sets its host's min-height */
  scatter: number;
  /** negative, applied to every line after the first */
  marginTop: number;
};

/**
 * CanvasText sizes its own host to leave the intro ring room:
 *   minHeight = max(160, scatter * 2.35 + particleSize * 4 + 32)
 * and that file must not be modified. At a 72px font that host is 160px against
 * a 112px line box, so two stacked lines sit far further apart than their
 * leading — the gap draft 02 widened. The difference is pulled back out with a
 * negative top margin, derived from the live font size rather than hardcoded so
 * it stays correct through a resize.
 *
 * Shrinking the ring alongside the box is the point: a font-derived scatter
 * spans ~90px inside a 112px slot at a 72px font, so it still cannot bleed into
 * the neighbouring line.
 */
function lineMetrics(fontSize: number): LineMetrics {
  const scatter = Math.max(MIN_SCATTER, Math.round(fontSize * SCATTER_FACTOR));
  const lineBox = Math.round(fontSize * LINE_BOX_FACTOR);
  const hostMinHeight = Math.max(160, Math.ceil(scatter * 2.35 + PARTICLE_SIZE * 4 + 32));
  // never positive: a host smaller than its line box needs no correction
  return { scatter, marginTop: Math.min(0, -(hostMinHeight - lineBox)) };
}

/**
 * The face this headline replaces. PageHero's h1 carries `font-footer-display`,
 * which globals.css resolves to var(--font-outfit) — not the global h1-h6 Syne —
 * so Outfit is what keeps the particle letterforms identical to the text they
 * stand in for.
 *
 * Resolved to a concrete family before it reaches the canvas: a 2D context
 * rejects `ctx.font` outright when the value contains var(), leaving the
 * context at its default "10px sans-serif", which would rasterise the glyphs at
 * 10px rather than merely in the wrong family. See use-resolved-font.ts.
 */
const HEADLINE_FONT_VAR = "--font-outfit";
const HEADLINE_FACES = ["700 1rem"] as const;
const FALLBACK_STACK = '"Helvetica Neue", Arial, sans-serif';

const MIN_FONT = 34;
const MAX_FONT = 72;
const VW_FACTOR = 0.056; // mirrors clamp(34px, 5.6vw, 72px)

/** Canvas rasterises glyphs immediately; with next/font that can happen before the
 *  real face is ready, so the particles would sample a fallback. Bumping this key
 *  once fonts resolve makes CanvasText re-sample from the correct letterforms. */
function useFontsReadyKey(): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) setTick((t) => t + 1);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return tick;
}

function useResponsiveFontSize(): number {
  const [size, setSize] = useState(MAX_FONT);
  useEffect(() => {
    const compute = () =>
      setSize(Math.max(MIN_FONT, Math.min(MAX_FONT, Math.round(window.innerWidth * VW_FACTOR))));
    compute();
    window.addEventListener("resize", compute, { passive: true });
    return () => window.removeEventListener("resize", compute);
  }, []);
  return size;
}

export function TeamHeadline({ lines, srText, as: Tag = "h2", className }: TeamHeadlineProps) {
  const fontsReadyKey = useFontsReadyKey();
  const fontSize = useResponsiveFontSize();
  /*
    Resolves on the first client tick and waits only on Outfit's own 700 face,
    rather than on document.fonts.ready, which gates on all eleven self-hosted
    families and would bump replayKey seconds in — restarting the intro halfway
    through. Undefined until known, which leaves CanvasText on its own system
    stack for that window.
  */
  const resolvedFamily = useResolvedFont(HEADLINE_FONT_VAR, HEADLINE_FACES);
  const fontFamily = resolvedFamily ? `${resolvedFamily}, ${FALLBACK_STACK}` : undefined;

  /*
    Pulls the hosts back to the leading the type wants. Applied to a wrapper
    rather than to the canvas host, so CanvasText keeps its full drawing area and
    the ring still has somewhere to spin; only the layout tightens. In px, not em
    — the heading inherits a body-sized font, so an em here would resolve against
    16px rather than the particle size.
  */
  const { scatter, marginTop } = lineMetrics(fontSize);

  return (
    <Tag className={cn("flex w-full flex-col items-center", className)}>
      <span className="sr-only">{srText}</span>
      {lines.map((line, i) => (
        /*
          aria-hidden because CanvasText labels itself: it carries role="img" with an
          aria-label and its own sr-only copy of the line. Left exposed, the heading's
          accessible name became srText followed by every line again — "The people
          behind the buzz. The people behind the buzz." srText above is the one
          announced and crawled copy.
        */
        <span
          key={line.text}
          aria-hidden
          className="block w-full"
          /* First line keeps its natural box; every line after it is pulled up
             by the difference between CanvasText's host and the line box. */
          style={i === 0 ? undefined : { marginTop }}
        >
        <CanvasText
          text={line.text}
          color={line.color ?? INK}
          fontSize={fontSize}
          fontWeight={700}
          particleSize={PARTICLE_SIZE}
          density={2}
          scatter={scatter}
          loadDuration={1}
          morphDuration={1.4}
          drift={0.6}
          /* 0.45 at a 110px radius dragged neighbouring glyphs into each other and
             read as smearing; a weaker pull over a tighter radius still pushes and
             settles while every glyph stays legible. */
          magnetic={line.magnetic ?? 0.3}
          magneticRadius={90}
          fontFamily={fontFamily}
          replayKey={`${fontsReadyKey}-${fontSize}-${resolvedFamily ?? "fallback"}-${i}`}
          className="w-full max-w-none"
        />
        </span>
      ))}
    </Tag>
  );
}
