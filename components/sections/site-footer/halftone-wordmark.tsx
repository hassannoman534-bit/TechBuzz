"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * The giant wordmark, printed as a field of halftone dots.
 *
 * Native rebuild of the 21st.dev "halftone-wordmark-footer". Only the halftone
 * idea is kept: set the word enormous on an offscreen mask, sample how much ink
 * covers each cell of a grid, and draw one dot per covered cell sized by the
 * square root of that coverage, so the tone stays even and the type keeps its
 * edges at any size. On a fine pointer the dots part on springs and warm from
 * lilac toward ion as they leave home; a click sends a ring through the word.
 *
 * What this does differently from the source, and why each one was needed:
 *
 * - **Only the dots near the pointer are redrawn.** The source cleared and
 *   repainted every dot every frame. A 2D canvas keeps its pixels between
 *   frames, and a dot can only move if the pointer or the ring reached it, so
 *   each frame clears the union of last frame's and this frame's reachable
 *   region and repaints just the dots whose home lies inside it. Everything
 *   else is already correct on the canvas and is left alone. At 1920 that is
 *   about 190 dots a frame instead of about 1,300.
 * - **One pass, twelve fills.** The source set `fillStyle` and called `fill()`
 *   once per dot. Here the warmth ramp is quantised into 12 buckets whose
 *   colours are built once, each dot is added to its bucket's Path2D in a
 *   single pass, and each non-empty bucket is filled once.
 * - **Dot pitch follows the type size, not the viewport width.** The source
 *   took a fixed px gap, so the same gap made a coarse print on a small screen
 *   and a fine one on a large screen, and the dot count swung with the box
 *   height. Pitch is derived from the fitted font size, the way a real halftone
 *   screen ruling follows the image, which keeps both the look and the count
 *   steady across breakpoints.
 * - **Transparent canvas.** The source filled its own background, which would
 *   have hidden the violet and ion glows the footer panel puts behind the word.
 *   Only the dots are drawn, so the panel shows through.
 * - **No per-frame grain.** The source composited a noise tile over the whole
 *   canvas every frame with `globalCompositeOperation = "overlay"`. Measured at
 *   about 17ms a frame of the sweep under 4x CPU throttle here, for texture the
 *   dots already provide, so it is gone.
 * - **The face is read off the host, not hardcoded.** `ctx.font` cannot parse
 *   `var(--font-outfit)`, and next/font only exposes the real family through
 *   that variable, so the resolved family is read from the host element (which
 *   carries `font-footer-display`) with getComputedStyle. The source shipped a
 *   literal font stack, which here would have silently printed in Arial.
 * - **No IntersectionObserver gate.** The footer panel is `position: fixed` and
 *   hidden by the parent's clip-path, so IO reports it on screen even when the
 *   page is nowhere near it. Sleeping when nothing moves covers the same ground.
 * - **Pointer response is fine-pointer only.** On touch, `pointerdown` fires at
 *   the start of every scroll, so the source's shock ring would fire on each
 *   swipe past the footer. Touch gets the static print.
 *
 * Costs no WebGL context: this is a 2D canvas, so the page budget is untouched.
 */

export type HalftoneWordmarkProps = {
  /** The word to print. Lowercase sets best. */
  text: string;
  /** Dots at rest. */
  ink: string;
  /** Colour a dot warms toward as it is pushed off its place. */
  warm: string;
  /** Weight of the printed face. */
  weight: number;
  /** Tracking for the printed face, in em. */
  tracking: number;
  /** Smallest and largest distance between dot centres, in CSS px. */
  gapRange: [number, number];
  /** Font size in CSS px that buys one px of gap, before the clamp. */
  gapPerSize: number;
  /** How far the pointer pushes, in CSS px. */
  radius: number;
  /** Strength of the push. */
  push: number;
  /** Distance in CSS px at which a dot is fully warm. */
  warmthSpan: number;
  /** Smallest share of the cap height that hangs below the bottom edge, 0 to 0.5.
   * A band too short for a width-filling word crops more rather than shrinking it,
   * up to MAX_CROP, so the word runs edge to edge wherever it can. */
  crop: number;
  /** Static print, no loop. */
  reduced: boolean;
  className?: string;
};

const TAU = Math.PI * 2;
const STRIDE = 7; // x, y, vx, vy, hx, hy, r
const BUCKETS = 12;
const COVERAGE_FLOOR = 0.06;
const RING_MS = 900;
const RING_BAND = 26;
/** Furthest a dot can be thrown from home, plus a dot radius of margin. */
const SLACK = 60;
const REST_SPEED = 0.02;
/** Past this, too little of the word is left to read, so shrink it instead. */
const MAX_CROP = 0.42;
const REST_DIST = 0.05;

type Box = { x0: number; y0: number; x1: number; y1: number };

const union = (a: Box | null, b: Box | null): Box | null => {
  if (!a) return b;
  if (!b) return a;
  return {
    x0: Math.min(a.x0, b.x0),
    y0: Math.min(a.y0, b.y0),
    x1: Math.max(a.x1, b.x1),
    y1: Math.max(a.y1, b.y1),
  };
};

/** Hex to [r, g, b]. Returns null for anything that is not #rgb or #rrggbb. */
function toRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** Area-true dot radius for a cell coverage in 0 to 1, so even tone reads even. */
function dotRadius(coverage: number, gap: number): number {
  const c = coverage < 0 ? 0 : coverage > 1 ? 1 : coverage;
  return Math.sqrt(c) * gap * 0.56;
}

export function HalftoneWordmark({
  text,
  ink,
  warm,
  weight,
  tracking,
  gapRange,
  gapPerSize,
  radius,
  push,
  warmthSpan,
  crop,
  reduced,
  className,
}: HalftoneWordmarkProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gapMin, gapMax] = gapRange;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const inkRgb = toRgb(ink) ?? [201, 194, 255];
    const warmRgb = toRgb(warm) ?? [34, 216, 255];
    // One colour string per bucket, built once instead of per dot per frame.
    const ramp: string[] = [];
    for (let i = 0; i < BUCKETS; i++) {
      const k = i / (BUCKETS - 1);
      ramp.push(
        `rgb(${Math.round(inkRgb[0] + (warmRgb[0] - inkRgb[0]) * k)} ` +
          `${Math.round(inkRgb[1] + (warmRgb[1] - inkRgb[1]) * k)} ` +
          `${Math.round(inkRgb[2] + (warmRgb[2] - inkRgb[2]) * k)})`,
      );
    }

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let w = 0;
    let h = 0;
    let dpr = 1;
    let dots = new Float32Array(0);
    let count = 0;
    let px = -1e5;
    let py = -1e5;
    let raf = 0;
    let awake = true;
    let ringX = 0;
    let ringY = 0;
    let ringAt = -1;
    let prevBox: Box | null = null;
    let needsFull = true;
    /** Whether the last frame that actually painted repainted the whole canvas. */
    let lastPaintWasFull = false;

    const layout = (): void => {
      const rect = host.getBoundingClientRect();
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Setting either dimension clears the canvas, so the next draw is a full one.
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      needsFull = true;
      prevBox = null;

      // `ctx.font` cannot read a CSS variable. The host carries the display face,
      // so getComputedStyle has already substituted it by the time we read it.
      const family = getComputedStyle(host).fontFamily || "sans-serif";

      const mask = document.createElement("canvas");
      mask.width = w;
      mask.height = h;
      const m = mask.getContext("2d", { willReadFrequently: true });
      if (!m) return;

      const word = text || " ";
      const setFace = (size: number): void => {
        m.font = `${weight} ${size}px ${family}`;
        // Supported in current Chromium, Safari and Firefox; ignored elsewhere.
        if ("letterSpacing" in m) m.letterSpacing = `${tracking}em`;
      };

      // Fit the ink, not the advance box, so the word runs edge to edge with no
      // optical gap from the first and last glyph's side bearings.
      setFace(100);
      const probe = m.measureText(word);
      const inkAt100 = probe.actualBoundingBoxLeft + probe.actualBoundingBoxRight;
      const capAt100 = probe.actualBoundingBoxAscent || 72;
      if (inkAt100 <= 0) return;

      // The word is set to the full width first. A band too short to hold it is
      // answered by cropping more of the cap, not by shrinking the word and
      // leaving it stranded in the middle of the band. Only once the crop would
      // eat the word does the size come down. Round down, never to nearest.
      const asked = Math.max(0, Math.min(0.5, crop));
      const byWidth = (100 * w) / inkAt100;
      const capByWidth = (capAt100 * byWidth) / 100;
      let c = capByWidth > 0 ? 1 - h / capByWidth : asked;
      if (c < asked) c = asked;
      let fitted = byWidth;
      if (c > MAX_CROP) {
        c = MAX_CROP;
        fitted = (100 * h) / (capAt100 * (1 - c));
      }
      const size = Math.max(8, Math.floor(fitted));

      setFace(size);
      const box = m.measureText(word);
      const cap = box.actualBoundingBoxAscent || size * 0.72;
      const inkWidth = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
      m.fillStyle = "#000";
      m.textBaseline = "alphabetic";
      // Centre the ink horizontally; sit the baseline below the edge by crop.
      m.fillText(word, (w - inkWidth) / 2 + box.actualBoundingBoxLeft, h + cap * c);
      const alpha = m.getImageData(0, 0, w, h).data;

      // Pitch follows the type size: a screen ruling, not a viewport constant.
      const gap = Math.max(3, Math.min(gapMax, Math.max(gapMin, Math.round(size / gapPerSize))));
      const cols = Math.ceil(w / gap);
      const rows = Math.ceil(h / gap);
      const next = new Float32Array(cols * rows * STRIDE);
      let n = 0;
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          // Coverage: mean alpha over a 3x3 sample of the cell.
          let sum = 0;
          for (let sy = 0; sy < 3; sy++) {
            const y = Math.min(h - 1, Math.floor(gy * gap + ((sy + 0.5) * gap) / 3));
            for (let sx = 0; sx < 3; sx++) {
              const x = Math.min(w - 1, Math.floor(gx * gap + ((sx + 0.5) * gap) / 3));
              sum += alpha[(y * w + x) * 4 + 3];
            }
          }
          const cov = sum / (9 * 255);
          if (cov < COVERAGE_FLOOR) continue;
          const hx = gx * gap + gap / 2;
          const hy = gy * gap + gap / 2;
          const j = n * STRIDE;
          next[j] = hx;
          next[j + 1] = hy;
          next[j + 4] = hx;
          next[j + 5] = hy;
          next[j + 6] = dotRadius(cov, gap);
          n++;
        }
      }
      dots = next;
      count = n;
      // Read by the measurement scripts; also handy in devtools.
      host.dataset.dots = String(n);
      host.dataset.gap = String(gap);
      awake = true;
    };

    const draw = (now: number): void => {
      const live = !reduced && fine.matches;
      const age = ringAt < 0 ? Infinity : now - ringAt;
      const ringLive = live && age < RING_MS;
      const ringR = age * 0.9;

      // Everything the pointer and the ring can reach this frame.
      let cur: Box | null = null;
      if (live && px > -1e4) {
        const reach = radius + SLACK;
        cur = { x0: px - reach, y0: py - reach, x1: px + reach, y1: py + reach };
      }
      if (ringLive) {
        const reach = ringR + RING_BAND + SLACK;
        cur = union(cur, { x0: ringX - reach, y0: ringY - reach, x1: ringX + reach, y1: ringY + reach });
      }

      const dirty = needsFull ? { x0: 0, y0: 0, x1: w, y1: h } : union(prevBox, cur);
      if (!dirty) {
        awake = false;
        return;
      }
      const cx0 = Math.max(0, Math.floor(dirty.x0));
      const cy0 = Math.max(0, Math.floor(dirty.y0));
      const cx1 = Math.min(w, Math.ceil(dirty.x1));
      const cy1 = Math.min(h, Math.ceil(dirty.y1));
      if (cx1 <= cx0 || cy1 <= cy0) {
        awake = false;
        prevBox = null;
        return;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(cx0, cy0, cx1 - cx0, cy1 - cy0);

      // A dot with ink inside the cleared rect has its home within SLACK of it.
      const tx0 = cx0 - SLACK;
      const ty0 = cy0 - SLACK;
      const tx1 = cx1 + SLACK;
      const ty1 = cy1 + SLACK;

      const paths: Path2D[] = [];
      const used: number[] = [];
      for (let i = 0; i < BUCKETS; i++) {
        paths.push(new Path2D());
        used.push(0);
      }

      let moving = false;
      let offHome: Box | null = null;

      for (let i = 0; i < count; i++) {
        const j = i * STRIDE;
        const hx = dots[j + 4];
        const hy = dots[j + 5];
        if (hx < tx0 || hx > tx1 || hy < ty0 || hy > ty1) continue;

        let x = dots[j];
        let y = dots[j + 1];
        let vx = dots[j + 2];
        let vy = dots[j + 3];

        if (live) {
          // Whether a force is acting on this dot this frame. Only a dot being
          // held off its place is in equilibrium; one travelling home on its
          // own has to keep the loop alive until it actually arrives.
          let held = false;
          if (ringLive) {
            // A band of push travelling out from the click, fading as it goes.
            const rx = hx - ringX;
            const ry = hy - ringY;
            const d = Math.sqrt(rx * rx + ry * ry) + 0.001;
            const band = 1 - Math.min(1, Math.abs(d - ringR) / RING_BAND);
            if (band > 0) {
              const f = band * push * 1.25 * (1 - age / RING_MS);
              vx += (rx / d) * f;
              vy += (ry / d) * f;
              held = true;
            }
          }
          const dx = x - px;
          const dy = y - py;
          const d2 = dx * dx + dy * dy;
          if (d2 < radius * radius) {
            const d = Math.sqrt(d2) + 0.001;
            const f = (1 - d / radius) * push;
            vx += (dx / d) * f;
            vy += (dy / d) * f;
            held = true;
          }
          // Spring home, damped. Away from the pointer a displaced dot always
          // heads back and comes to rest.
          vx = (vx + (hx - x) * 0.05) * 0.84;
          vy = (vy + (hy - y) * 0.05) * 0.84;
          x += vx;
          y += vy;

          const speed = Math.abs(vx) + Math.abs(vy);
          const dist = Math.abs(x - hx) + Math.abs(y - hy);
          if (speed <= REST_SPEED && dist <= REST_DIST) {
            x = hx;
            y = hy;
            vx = 0;
            vy = 0;
          } else if (speed > REST_SPEED || (dist > REST_DIST && !held)) {
            // Real velocity keeps the loop alive, and so does a dot that is off
            // its place with nothing holding it there. The spring is underdamped,
            // so a dot on its way home passes through near-zero speed at every
            // turn of its swing, and all the dots the pointer threw turn together.
            // Sleeping on speed alone parked the whole field off home, warm and
            // frozen, until the next full repaint. A dot held by a resting
            // pointer is still in equilibrium and still needs no more frames.
            moving = true;
          }
          dots[j] = x;
          dots[j + 1] = y;
          dots[j + 2] = vx;
          dots[j + 3] = vy;
        }

        let b = 0;
        const off = Math.abs(x - hx) + Math.abs(y - hy);
        if (off > REST_DIST) {
          const k = Math.min(1, Math.hypot(x - hx, y - hy) / warmthSpan);
          b = Math.min(BUCKETS - 1, Math.round(k * (BUCKETS - 1)));
          // Keep the region holding displaced dots dirty, so the frame that
          // brings them home clears the pixels they are leaving behind.
          const seen = { x0: Math.min(x, hx), y0: Math.min(y, hy), x1: Math.max(x, hx), y1: Math.max(y, hy) };
          offHome = union(offHome, seen);
        }

        const p = paths[b];
        const rad = dots[j + 6];
        // moveTo first: without it arc() joins the previous dot with a line.
        p.moveTo(x + rad, y);
        p.arc(x, y, rad, 0, TAU);
        used[b]++;
      }

      // Clipped to the rect that was actually cleared. Dots in the SLACK margin
      // are collected so that any part of them pushed into that rect still
      // prints, but their home pixels outside it were never cleared, and filling
      // those again would add alpha to the same anti-aliased edges every frame
      // until the dot slowly fattened and darkened. Clipping keeps a partial
      // repaint identical to a full one.
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx0, cy0, cx1 - cx0, cy1 - cy0);
      ctx.clip();
      for (let i = 0; i < BUCKETS; i++) {
        if (!used[i]) continue;
        ctx.fillStyle = ramp[i];
        ctx.fill(paths[i]);
      }
      ctx.restore();

      lastPaintWasFull = needsFull;
      needsFull = false;
      if (offHome) {
        offHome = {
          x0: offHome.x0 - SLACK,
          y0: offHome.y0 - SLACK,
          x1: offHome.x1 + SLACK,
          y1: offHome.y1 + SLACK,
        };
      }
      prevBox = union(cur, offHome);
      awake = moving || ringLive;
    };

    const loop = (now: number): void => {
      raf = 0;
      draw(now);
      if (!awake && !lastPaintWasFull) {
        // Settle on a full repaint. Neighbouring dots overlap at this pitch, and
        // while they are warmed into different buckets each bucket is its own
        // fill, so the overlaps take alpha twice and that region ends denser than
        // the same dots painted at rest. The dirty rect shrinks as the dots come
        // home, which would leave the outer part of it carrying that extra
        // density until something else forced a repaint. Spending one full frame
        // on the way to sleep makes the resting image exactly the one a full
        // repaint gives, and it costs a single frame per interaction.
        needsFull = true;
        awake = true;
      }
      if (awake) raf = requestAnimationFrame(loop);
    };
    const wake = (): void => {
      awake = true;
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const local = (e: PointerEvent): [number, number] => {
      const b = canvas.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    const onMove = (e: PointerEvent): void => {
      if (reduced || !fine.matches) return;
      const p = local(e);
      px = p[0];
      py = p[1];
      wake();
    };
    const onLeave = (): void => {
      px = -1e5;
      py = -1e5;
      wake();
    };
    const onDown = (e: PointerEvent): void => {
      if (reduced || !fine.matches) return;
      const p = local(e);
      ringX = p[0];
      ringY = p[1];
      ringAt = performance.now();
      wake();
    };

    const repaint = (): void => {
      layout();
      draw(performance.now());
      if (!reduced) wake();
    };

    repaint();

    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointerdown", onDown);

    const ro = new ResizeObserver(repaint);
    ro.observe(host);

    // A face that lands after first paint re-sets the word in its real metrics.
    let alive = true;
    void document.fonts?.ready.then(() => {
      if (alive) repaint();
    });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
    };
  }, [text, ink, warm, weight, tracking, gapMin, gapMax, gapPerSize, radius, push, warmthSpan, crop, reduced]);

  return (
    <div
      ref={hostRef}
      className={cn("relative isolate h-full w-full overflow-hidden font-footer-display", className)}
      style={{ fontWeight: weight }}
    >
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 block h-full w-full" />
      <span className="sr-only">{text}</span>
    </div>
  );
}
