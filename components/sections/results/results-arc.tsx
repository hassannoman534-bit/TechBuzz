"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArcGallery, type ArcItem } from "@/components/ui/arc-gallery";
import { paintPoster } from "./result-poster";
import type { Result, Scope } from "./results.config";

type ResultsArcProps = {
  scope: Scope;
  items: Result[];
  onSelect: (r: Result) => void;
};

/**
 * The featured results on the Arc Gallery. The section pins for a few screens and page scroll
 * runs the strip through it, so Lenis keeps the page moving; drag and throw still work, and a
 * click opens the result in the drawer. Posters are painted once per market switch.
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
          caption: `${r.place}. ${r.channel}, ${r.period}.`,
        })),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [items, scope]);

  const live = panels && panels.scope === scope ? panels.items : null;

  return (
    <section
      ref={track}
      aria-label="Featured results"
      className="relative font-footer-display"
      style={{ height: `${100 + travel * 40}svh` }}
    >
      <div className="sticky top-0 h-svh" data-cursor="explore">
        {live ? (
          <ArcGallery
            key={scope}
            items={live}
            track={track}
            travel={travel}
            accent="#e7eaf3"
            ink="rgba(231,234,243,0.55)"
            titleWeight={500}
            captionWeight={400}
            ratio={1.48}
            parallax={0.5}
            onSelect={(i) => onSelect(items[i])}
          >
            <ArcHeading count={items.length} scope={scope} />
          </ArcGallery>
        ) : (
          <div className="relative h-svh">
            <ArcHeading count={items.length} scope={scope} />
            <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center gap-6 opacity-40">
              {[0, 1, 2].map((i) => (
                <div key={i} className="aspect-[1.48] w-[min(34vw,520px)] animate-pulse rounded-[10px] bg-white/[0.04]" />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function ArcHeading({ count, scope }: { count: number; scope: Scope }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-[1] mx-auto flex max-w-[1440px] items-end justify-between px-[clamp(1.25rem,5vw,4rem)] pt-[clamp(5.5rem,11svh,7.5rem)]">
      <motion.h2
        className="font-footer-display text-[clamp(1.9rem,3.6vw,3rem)] font-medium leading-[1.05] tracking-[-0.03em] text-white"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      >
        {scope === "international" ? "Featured, worldwide." : "Featured, in Pakistan."}{" "}
        <span className="text-white/40 [@media(pointer:coarse)]:hidden">Scroll or drag.</span>
        <span className="hidden text-white/40 [@media(pointer:coarse)]:inline">Swipe to browse.</span>
      </motion.h2>
      <p className="hidden text-right font-footer-text text-[0.78rem] uppercase tracking-[0.22em] text-white/45 md:block">
        {String(count).padStart(2, "0")} featured
        <br />
        Click one to open it
      </p>
    </div>
  );
}
