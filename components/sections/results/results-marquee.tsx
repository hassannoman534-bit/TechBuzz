"use client";

import { useEffect, useRef } from "react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";

type ResultsMarqueeProps = { names: string[] };

const FULL = 46; // pixels a second at rest
const SLOW = 9; // pixels a second while the pointer is over it

/**
 * The client strip between the hero and the gallery.
 *
 * Driven by one rAF loop rather than a CSS animation, because the pointer should slow it rather
 * than stop it: a CSS animation can only be paused, and changing its duration mid-run jumps the
 * strip to a new position. Here the speed eases between two values, so it settles into the slower
 * crawl and back out of it. Transform only, and the loop stops when the strip is off screen.
 */
export function ResultsMarquee({ names }: ResultsMarqueeProps) {
  const host = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotionSafe();

  useEffect(() => {
    const box = host.current;
    const el = track.current;
    if (!box || !el || reduce) return;

    let x = 0;
    let speed = FULL;
    let target = FULL;
    let raf = 0;
    let last = performance.now();
    let visible = true;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      speed += (target - speed) * (1 - Math.exp(-dt * 3.5));
      x -= speed * dt;
      const half = el.scrollWidth / 2;
      if (half > 0 && -x >= half) x += half;
      el.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
      if (raf || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(box);

    const slow = () => {
      target = SLOW;
    };
    const go = () => {
      target = FULL;
    };
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (fine) {
      box.addEventListener("pointerenter", slow);
      box.addEventListener("pointerleave", go);
    }
    wake();
    return () => {
      io.disconnect();
      box.removeEventListener("pointerenter", slow);
      box.removeEventListener("pointerleave", go);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduce]);

  const row = () => (
    <ul aria-hidden className="flex shrink-0 items-center">
      {names.map((n) => (
        <li key={n} className="flex items-center whitespace-nowrap font-footer-display text-[clamp(1.3rem,2.4vw,2rem)] font-medium tracking-[-0.02em] text-white/35">
          <span className="px-[clamp(1rem,2.4vw,2rem)]">{n}</span>
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#22d8ff]/60" />
        </li>
      ))}
    </ul>
  );

  return (
    <div ref={host} className="relative overflow-hidden border-y border-white/[0.07] py-6 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <p className="sr-only">Clients include {names.join(", ")}.</p>
      <div ref={track} className="flex w-max will-change-transform">
        {row()}
        {row()}
      </div>
    </div>
  );
}
