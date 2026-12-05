"use client";

import { useEffect, useRef, useState } from "react";
import { PeakChart } from "@/components/ui/peak-chart";
import { PEAKS, type Scope } from "./results.config";

const SCOPE_LABEL: Record<Scope, string> = { international: "International", local: "Local" };
const LABEL_SCOPE: Record<string, Scope> = { International: "international", Local: "local" };
const FONT = 'var(--font-inter-tight), "Helvetica Neue", Arial, sans-serif';

type ResultsPeaksProps = {
  scope: Scope;
  onScope: (s: Scope) => void;
};

/**
 * The two Peak Chart cards. Their period menu doubles as the market switch, so it stays in
 * step with the dock: pick Local in either place and both lines morph to the Pakistan series.
 * Card width follows the column (side by side from 900px, stacked below), quantised to 10px so
 * a resize does not repaint the glow field on every pixel.
 */
export function ResultsPeaks({ scope, onScope }: ResultsPeaksProps) {
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ w: number; stacked: boolean } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let t = 0;
    const measure = () => {
      const cw = el.clientWidth;
      const stacked = cw < 440;
      // Height matters as much as width: a 696 by 540 card plus its step must still leave the
      // headline and the figures their rows on a 650px laptop screen.
      const byHeight = (window.innerHeight - (stacked ? 250 : 236)) / (stacked ? 2.78 : 1.41);
      const raw = Math.min(440, stacked ? cw : (cw - 22) / 2, byHeight);
      const w = Math.max(170, Math.floor(raw / 10) * 10); // floor, so rounding never breaks the cap
      setFit((p) => (p && p.w === w && p.stacked === stacked ? p : { w, stacked }));
    };
    measure();
    const ro = new ResizeObserver(() => {
      window.clearTimeout(t);
      t = window.setTimeout(measure, 120);
    });
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.clearTimeout(t);
    };
  }, []);

  const [a, b] = PEAKS[scope];
  const shared = {
    font: FONT,
    trend: "none" as const,
    periods: ["International", "Local"],
    period: SCOPE_LABEL[scope],
    onPeriodChange: (p: string) => onScope(LABEL_SCOPE[p] ?? "international"),
  };

  return (
    <div ref={box} className="relative w-full">
      {fit ? (
        <div className={fit.stacked ? "flex flex-col items-center gap-7" : "flex items-start justify-center gap-[22px]"}>
          <PeakChart
            {...shared}
            width={fit.w}
            data={a.data}
            labels={a.labels}
            value={a.value}
            valueSuffix={a.suffix}
            decimals={a.decimals}
            title={a.title}
            caption={a.caption}
            updatedText={a.updated}
            accent={a.accent}
            formatValue={(v) => `${Number(v.toFixed(2))}${a.suffix}`}
          />
          <div style={fit.stacked ? undefined : { marginTop: Math.round(fit.w * 0.12) }}>
            <PeakChart
              {...shared}
              width={fit.w}
              data={b.data}
              labels={b.labels}
              value={b.value}
              valueSuffix={b.suffix}
              decimals={b.decimals}
              title={b.title}
              caption={b.caption}
              updatedText={b.updated}
              accent={b.accent}
              formatValue={(v) => (b.suffix === "k" ? Math.round(v).toLocaleString("en-US") : `${Number(v.toFixed(2))}${b.suffix}`)}
            />
          </div>
        </div>
      ) : (
        <div aria-hidden className="h-[clamp(18rem,42vh,30rem)]" />
      )}
    </div>
  );
}
