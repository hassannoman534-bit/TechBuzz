"use client";

import { useEffect, useRef, useState } from "react";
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

/**
 * The featured results, on the arc. The section pins for a few screens and page scroll runs the
 * strip through it, so Lenis keeps driving the page; drag and throw still work, and a click opens
 * the result. The row sits low enough that the heading band above it is never crossed by a panel
 * title, and each poster is painted once per market switch.
 */
export function ResultsArc({ scope, items, onSelect }: ResultsArcProps) {
  const track = useRef<HTMLDivElement>(null);
  const [panels, setPanels] = useState<{ scope: Scope; items: ArcItem[] } | null>(null);
  const travel = Math.max(3, Math.min(items.length - 1, 6));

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
      <div className="sticky top-0 h-svh overflow-hidden" data-cursor="explore">
        <Band count={items.length} scope={scope} />
        {live ? (
          <ArcGallery
            key={scope}
            items={live}
            track={track}
            travel={travel}
            centerY={0.06}
            fit={0.52}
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
          <div className="absolute inset-x-0 top-[58%] flex -translate-y-1/2 justify-center gap-6 opacity-30">
            {[0, 1, 2].map((i) => (
              <div key={i} className="aspect-[1.48] w-[min(34vw,500px)] animate-pulse rounded-[10px] bg-white/[0.04]" />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** The heading band. It owns the top of the screen; the strip starts below it. */
function Band({ count, scope }: { count: number; scope: Scope }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-[1] mx-auto max-w-[1440px] px-[clamp(1.25rem,5vw,4rem)] pt-[clamp(5rem,10.5svh,7rem)]">
      <div className="flex items-end justify-between gap-6 border-b border-white/[0.07] pb-[clamp(0.75rem,1.6vh,1.25rem)]">
        <div>
          <Micro rule className="mb-4">Featured</Micro>
          <GlowingText
            key={scope}
            lines={[scope === "international" ? "Featured, worldwide." : "Featured, in Pakistan."]}
            leading={1.05}
            className="text-[clamp(1.75rem,3.4vw,2.9rem)]"
          />
        </div>
        <div className="hidden shrink-0 text-right sm:block">
          <Micro className="text-white/40">{String(count).padStart(2, "0")} results</Micro>
          <p className="mt-2 font-footer-text text-[0.78rem] text-white/35">
            <span className="[@media(pointer:coarse)]:hidden">Scroll or drag · click to open</span>
            <span className="hidden [@media(pointer:coarse)]:inline">Swipe · tap to open</span>
          </p>
        </div>
      </div>
    </div>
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
