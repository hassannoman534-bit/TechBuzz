"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { ArcGallery, type ArcItem } from "@/components/ui/arc-gallery";
import { GlowingText } from "@/components/ui/glowing-text";
import { paintPoster } from "./result-poster";
import { Micro } from "./micro";
import type { Result, Scope } from "./results.config";
import { MARKETS } from "./results.config";

type ResultsArcProps = {
  scope: Scope;
  items: Result[];
  onSelect: (r: Result) => void;
};

const COUNT_WORD: Record<number, string> = { 1: "One", 2: "Two", 3: "Three", 4: "Four", 5: "Five", 6: "Six", 7: "Seven", 8: "Eight", 9: "Nine" };

/** Clear space kept under the heading, and above whatever is docked at the foot of the screen. */
const BAND_GAP = 26;
const FOOT = 96;

/**
 * The featured results, on the arc. The section pins for a few screens and page scroll runs the
 * strip through it; drag and throw still work, and a click opens the result.
 *
 * The heading band is measured and handed to the gallery, which sizes the row inside what is left.
 * Reserving a share of the height instead was what let a panel title ride up into the heading on a
 * short window: the band is type, so it stops shrinking long before the window does.
 */
export function ResultsArc({ scope, items, onSelect }: ResultsArcProps) {
  const track = useRef<HTMLDivElement>(null);
  const bandRef = useRef<HTMLDivElement>(null);
  const [band, setBand] = useState(170);
  const [panels, setPanels] = useState<{ scope: Scope; items: ArcItem[] } | null>(null);
  const travel = Math.max(3, Math.min(items.length - 1, 6));

  useLayoutEffect(() => {
    const el = bandRef.current;
    if (!el) return;
    /**
     * Measured against the element's own offset parent, which is the sticky pane, never against the
     * section's viewport rect. The section is several screens tall and pins, so its rect top runs to
     * minus two thousand as the page scrolls; reading the band from it returned 1733 instead of 173
     * the moment anything re-measured mid-scroll, `room` fell to its floor, and every panel collapsed.
     * offsetTop and offsetHeight are layout values, so they do not move with the scroll.
     */
    const read = () => {
      const h = el.offsetTop + el.offsetHeight + BAND_GAP;
      setBand((b) => (Math.abs(b - h) < 2 ? b : h));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    window.addEventListener("resize", read);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", read);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all(items.map((r, i) => paintPoster(r, i))).then((images) => {
      if (cancelled) return;
      setPanels({
        scope,
        items: items.map((r, i) => ({
          image: images[i],
          title: r.client,
          caption: `${r.market ? MARKETS[r.market].name : r.place} · ${r.channel}`,
        })),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [items, scope]);

  const live = panels && panels.scope === scope ? panels.items : null;

  return (
    <section ref={track} aria-label="Featured results" className="relative" style={{ height: `${100 + travel * 40}svh` }}>
      {/* No cursor mode is set here: the gallery marks its own pane while a panel is under the
          pointer, so the Open badge and the site cursor are never both on screen. */}
      <div className="sticky top-0 h-svh overflow-hidden">
        <div ref={bandRef} className="pointer-events-none absolute inset-x-0 top-0 z-[1] mx-auto max-w-[1440px] px-[clamp(1.25rem,5vw,4rem)] pt-[clamp(4.5rem,9.5svh,6.5rem)]">
          <Micro rule className="mb-3">Featured</Micro>
          <GlowingText
            key={scope}
            lines={[scope === "international" ? `${COUNT_WORD[items.length] ?? items.length} we would show first.` : "What we run in Pakistan."]}
            leading={1.05}
            className="text-[clamp(1.5rem,2.7vw,2.3rem)]"
          />
        </div>

        {live ? (
          <ArcGallery
            key={scope}
            items={live}
            track={track}
            travel={travel}
            band={band}
            foot={FOOT}
            accent="#e7eaf3"
            ink="rgba(231,234,243,0.5)"
            titleWeight={500}
            captionWeight={400}
            ratio={1.48}
            parallax={0.5}
            onSelect={(i) => onSelect(items[i])}
            cursor={<OpenCursor />}
          />
        ) : (
          <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center gap-6 opacity-30">
            {[0, 1, 2].map((i) => (
              <div key={i} className="aspect-[1.48] w-[min(34vw,520px)] animate-pulse rounded-[10px] bg-white/[0.04]" />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** Follows the pointer over a panel: the navbar's glass, with the one word that matters. */
function OpenCursor() {
  return (
    <span className="grid h-[4.5rem] w-[4.5rem] place-items-center rounded-full border border-white/25 bg-[rgba(10,12,30,0.4)] text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_18px_40px_-16px_rgba(0,0,0,0.9)] backdrop-blur-[10px] backdrop-saturate-150">
      <span className="flex flex-col items-center gap-0.5">
        <ArrowUpRight size={15} className="text-[#9befff]" />
        <span className="font-footer-text text-[0.62rem] uppercase tracking-[0.2em]">Open</span>
      </span>
    </span>
  );
}
