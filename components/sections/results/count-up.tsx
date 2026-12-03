"use client";

import { useEffect, useRef } from "react";
import { animate } from "framer-motion";

type CountUpProps = {
  /** The figure exactly as published, e.g. "$126,925", "4.5", "2,600+", "CA$14.73". */
  value: string;
  className?: string;
  duration?: number;
};

const PARTS = /^([^\d]*?)(\d[\d,]*\.?\d*)(.*)$/;

/**
 * Counts a published figure up from zero the first time it scrolls into view. Writes the
 * text straight to the element, so no React render per frame. Anything it cannot parse
 * ("3 weeks" still parses, "+54%" too) is shown as is. Reduced motion shows the final text.
 */
export function CountUp({ value, className, duration = 1.6 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const m = PARTS.exec(value);
    if (!m || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = value;
      return;
    }
    const [, pre, num, post] = m;
    const target = Number(num.replace(/,/g, ""));
    const decimals = num.includes(".") ? num.split(".")[1].length : 0;
    const commas = num.includes(",");
    const fmt = (n: number) =>
      pre +
      (commas
        ? n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        : n.toFixed(decimals)) +
      post;
    el.textContent = fmt(0);
    let stop: (() => void) | undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const c = animate(0, target, {
          duration,
          ease: [0.16, 1, 0.3, 1],
          onUpdate: (v) => {
            el.textContent = fmt(v);
          },
          onComplete: () => {
            el.textContent = value;
          },
        });
        stop = () => c.stop();
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, [value, duration]);

  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {value}
    </span>
  );
}
