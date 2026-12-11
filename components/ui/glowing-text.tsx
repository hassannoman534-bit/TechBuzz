"use client";

/**
 * Glowing Text, built using Hyperiux Vault (https://vault.hyperiux.com), adapted for TechBuzz.
 *
 * Each character fades in, flares white, then settles to a steady afterglow. Changes from the
 * original: it renders a heading (or any tag) instead of a full-screen section, plays on mount or
 * when it scrolls into view rather than immediately, takes its colour from the page instead of
 * props, and keeps the whole line readable to a screen reader. Delays are inline custom properties
 * and the animation is paused until it plays, so nothing re-renders per character.
 */

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ElementType } from "react";
import { cn } from "@/lib/utils";
import { useOpticalCentre } from "@/lib/use-optical-centre";

export type GlowingTextProps = {
  /** One string per line. Lines run one after another. */
  lines: string[];
  /** The element to render. Defaults to h2. */
  as?: ElementType;
  /** For aria-labelledby on a section the heading names. */
  id?: string;
  className?: string;
  /** Play as soon as it mounts (a page's own heading) or when it scrolls into view. */
  trigger?: "mount" | "view";
  /** Seconds before the first character of the first line. */
  delay?: number;
  /** Seconds between characters. */
  stagger?: number;
  /** Seconds a single character takes to flare and settle. */
  duration?: number;
  /** Seconds between the end of one line and the start of the next. */
  lineGap?: number;
  /** 0 to 1. How bright the flare is at its peak. */
  intensity?: number;
  /** Resting colour once the flare has settled. */
  color?: string;
  /** The flare colour. White reads as light rather than as a tint. */
  glow?: string;
  /** Line height. Inline, because the global heading rule beats a Tailwind leading class. */
  leading?: number;
  /**
   * Lines, by index, set in the accent face (Instrument Serif italic) instead
   * of Outfit. The site's lockup is a plain bold line over an accent line, so
   * a two line heading usually passes [1].
   */
  accentLines?: number[];
  /** Resting colour of the accent lines. Lilac, so the serif reads as light rather than as a second white. */
  accentColor?: string;
  /**
   * An ampersand inside an Outfit line is set in the accent face. The serif
   * italic ampersand is the one glyph that ties the two faces together in a
   * single line, which is why editorial lockups reach for it.
   */
  accentAmpersand?: boolean;
  /**
   * For centred headings: hang a trailing full stop and centre each line on
   * its ink rather than its box (lib/use-optical-centre). Leave off for a left
   * aligned heading, where both would move it off its edge.
   */
  centred?: boolean;
};

type CharStyle = CSSProperties & { "--c-delay": string };

const CSS = `
.gt-char{display:inline-block;line-height:inherit;opacity:0;animation-name:gt-flare;animation-duration:var(--gt-dur);animation-timing-function:ease-out;animation-delay:var(--c-delay);animation-fill-mode:forwards;animation-play-state:paused}
[data-gt-play="on"] .gt-char{animation-play-state:running}
.gt-word{display:inline-block;line-height:inherit;white-space:nowrap}
@keyframes gt-flare{
  0%{opacity:0;text-shadow:none}
  55%{opacity:1;color:var(--gt-glow);text-shadow:0 0 7px var(--gt-flare),0 0 18px var(--gt-flare),0 0 34px var(--gt-flare)}
  100%{opacity:1;color:var(--gt-ink);text-shadow:none}
}
@media (prefers-reduced-motion:reduce){
  .gt-char{animation-name:gt-fade;animation-duration:.35s;animation-delay:0s;color:var(--gt-ink)}
  @keyframes gt-fade{from{opacity:0}to{opacity:1}}
}
`;

function withAlpha(color: string, alpha: number): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(color.trim());
  if (!hex) return color;
  const n = Number.parseInt(hex[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function GlowingText({
  lines,
  as,
  id,
  className,
  trigger = "view",
  delay = 0.05,
  stagger = 0.022,
  duration = 0.62,
  lineGap = 0.04,
  intensity = 0.62,
  color = "#e7eaf3",
  glow = "#ffffff",
  leading = 0.98,
  accentLines,
  accentColor = "#c9c2ff",
  accentAmpersand = true,
  centred = false,
}: GlowingTextProps) {
  const Tag = (as ?? "h2") as ElementType;
  const ref = useRef<HTMLElement>(null);
  const [play, setPlay] = useState(trigger === "mount");
  useOpticalCentre(ref, centred);

  useEffect(() => {
    if (trigger === "mount") return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setPlay(true);
      },
      { threshold: 0.25, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [trigger]);

  // One pass over the lines, so every character knows when its turn comes.
  const timed = useMemo(() => {
    const out: { line: string; start: number }[] = [];
    let clock = delay;
    for (const line of lines) {
      out.push({ line, start: clock });
      clock += Math.max(0, Array.from(line).length - 1) * stagger + duration + lineGap;
    }
    return out;
  }, [lines, delay, stagger, duration, lineGap]);

  return (
    <>
      {/* Outside the heading: a <style> inside one is invalid, and it lands in its textContent. */}
      <style>{CSS}</style>
      <Tag
        ref={ref}
        id={id}
        data-gt-play={play ? "on" : "off"}
        className={cn("font-footer-display font-medium tracking-[-0.045em]", className)}
        style={
          {
            "--gt-ink": color,
            "--gt-glow": glow,
            "--gt-flare": withAlpha(glow, Math.min(0.92, intensity)),
            "--gt-dur": `${duration}s`,
            color,
            lineHeight: leading,
          } as CSSProperties
        }
      >
        <span className="sr-only">{lines.join(" ")}</span>
        {timed.map(({ line, start }, l) => {
          const accent = accentLines?.includes(l) ?? false;
          const words = line.split(" ");
          const hang = centred && line.endsWith(".");
          return (
            <span
              key={`${line}-${l}`}
              aria-hidden
              data-optical-line={centred ? "" : undefined}
              data-hang={hang ? "" : undefined}
              className={cn(
                "block",
                accent && "font-accent",
                // A centred line ending in a full stop is pushed left by half its
                // advance; this balances it so the words sit on the axis.
                hang && (accent ? "hang-stop-accent" : "hang-stop"),
              )}
              style={accent ? ({ "--gt-ink": accentColor, color: accentColor } as CSSProperties) : undefined}
            >
              {words.map((word, w) => {
                // Characters are numbered across the whole line, so the flare runs left to right
                // through the words rather than restarting inside each one.
                const before = words.slice(0, w).reduce((n, x) => n + Array.from(x).length + 1, 0);
                const chars = Array.from(word);
                return (
                  <span key={`${word}-${w}`}>
                    <span className="gt-word">
                      {chars.map((ch, i) => {
                        const amp = !accent && accentAmpersand && ch === "&";
                        return (
                          <span
                            key={`${ch}-${i}`}
                            className={cn("gt-char", amp && "font-accent")}
                            style={
                              {
                                "--c-delay": `${(start + (before + i) * stagger).toFixed(3)}s`,
                                ...(amp ? { "--gt-ink": accentColor } : null),
                              } as CharStyle
                            }
                          >
                            {ch}
                          </span>
                        );
                      })}
                    </span>
                    {w < words.length - 1 && " "}
                  </span>
                );
              })}
            </span>
          );
        })}
      </Tag>
    </>
  );
}

export default GlowingText;
