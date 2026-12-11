"use client";

import { useEffect, type RefObject } from "react";

/**
 * Optical centring for centred display lines.
 *
 * The browser centres a line by its advance box. The eye centres it by its ink.
 * At display sizes the two disagree by enough to see, for two reasons that both
 * live in the glyphs, not the layout:
 *
 * - Letter spacing is added after the last letter too. At -0.045em the box
 *   stops short of the ink on the right, so a tightly tracked line drifts right.
 * - The first and last glyphs have uneven side bearings. An italic w starts
 *   well inside its own box; a B starts almost on it; a g ends past it.
 *
 * Measured on the Dec 2026 heroes before this existed, words' ink centre
 * against the page axis: +4px and +7px on the home lockup at 1915, +6.5px on
 * "Everything your". The amount changes with every word, so no fixed nudge can
 * correct it. Each line measures its own first and last glyph with the canvas
 * ink metrics of the face actually rendering them, and moves by the
 * difference, with the `translate` property so it composes with any transform
 * an entrance animation owns.
 *
 * A line marked data-hang has a trailing full stop hung by padding (the
 * hang-stop utilities). The stop is left out of the words being centred, which
 * is the point of hanging it.
 *
 * A line that has wrapped onto more than one row is left alone.
 *
 * Runs on mount, again when the faces have loaded, and on resize. It writes
 * one style per line and never sets React state.
 */

type Edge = { ch: string; el: Element };

function edgeChars(root: HTMLElement, skipStop: boolean): { first: Edge; last: Edge; stop: Edge | null } | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const chars: Edge[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el) continue;
    for (const ch of Array.from((n as Text).data)) if (!/\s/.test(ch)) chars.push({ ch, el });
  }
  if (!chars.length) return null;
  let stop: Edge | null = null;
  if (skipStop && chars.length > 1 && chars[chars.length - 1].ch === ".") stop = chars.pop() ?? null;
  return { first: chars[0], last: chars[chars.length - 1], stop };
}

function measure(ctx: CanvasRenderingContext2D, { ch, el }: Edge) {
  const cs = getComputedStyle(el);
  // ctx.font cannot read a CSS variable; the computed family is already resolved.
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = ctx.measureText(ch);
  return {
    adv: m.width,
    left: m.actualBoundingBoxLeft,
    right: m.actualBoundingBoxRight,
    ls: Number.parseFloat(cs.letterSpacing) || 0,
  };
}

/** How far right of its box centre a line's ink centre sits, in px. */
export function opticalOffset(line: HTMLElement, ctx: CanvasRenderingContext2D): number {
  const edges = edgeChars(line, line.dataset.hang !== undefined);
  if (!edges) return 0;
  const f = measure(ctx, edges.first);
  const l = measure(ctx, edges.last);
  const cs = getComputedStyle(line);
  const padStart = Number.parseFloat(cs.paddingInlineStart) || 0;
  const padEnd = Number.parseFloat(cs.paddingInlineEnd) || 0;
  // Empty space between the box edge and the ink, each side.
  const lead = padStart - f.left;
  let trail = padEnd + l.adv + l.ls - l.right;
  if (edges.stop) {
    const s = measure(ctx, edges.stop);
    trail += s.adv + s.ls;
  }
  return (lead - trail) / 2;
}

export function useOpticalCentre(rootRef: RefObject<HTMLElement | null>, enabled = true): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return;

    const apply = (): void => {
      root.querySelectorAll<HTMLElement>("[data-optical-line]").forEach((line) => {
        // Measure from the uncorrected position, so repeated runs do not stack.
        line.style.translate = "";
        // A line that has wrapped (a phone) is several centred lines, and the
        // first and last glyph no longer describe any one of them. Leave it.
        const lh = Number.parseFloat(getComputedStyle(line).lineHeight);
        if (lh > 0 && line.offsetHeight > lh * 1.5) return;
        const off = opticalOffset(line, ctx);
        line.style.translate = Math.abs(off) < 0.25 ? "" : `${(-off).toFixed(2)}px 0`;
      });
    };

    apply();
    let alive = true;
    void document.fonts?.ready.then(() => {
      if (alive) apply();
    });
    const ro = new ResizeObserver(apply);
    ro.observe(root);
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, [rootRef, enabled]);
}
