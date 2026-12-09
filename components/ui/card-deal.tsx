"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Card Deal, rebuilt for this project from the 21st.dev component of the same
 * name. Cards are dealt into a grid as the section scrolls: each one rises from
 * the lower corner on its side, turned and curled on its inner edge like a
 * sheet caught by the wind, filled with the light while it flies, then untwists,
 * flattens into its cell and the light drains out of it.
 *
 * What changed from the original, and why (measured on /pricing):
 *
 * - The original wrote --p, --form and --pan on the pinned panel every frame,
 *   and --r, --l, --sh, --fill and two edge variables on every card. Custom
 *   properties inherit, so each write restyled the whole subtree under it,
 *   every frame, for as long as the section scrolled. Here every frame writes
 *   transform and opacity straight onto the elements that move, and nothing
 *   else is invalidated. The layers that read progress get it as three plain
 *   numbers on their own small wrapper.
 * - 24 strips per card became 12. Each strip is a full copy of the card face
 *   clipped to its slice, so this halves the DOM for no visible change in the
 *   bend at these card sizes.
 * - The fill was a radial mask whose stops moved every frame, which repaints
 *   every strip every frame. It is now the same tinted face crossfading on
 *   opacity, which the compositor does for free.
 * - Shading is per strip, from that strip's own angle in the bend, rather than
 *   one value for the whole card. One opacity write each, and the curl reads
 *   as a rounded surface.
 * - Scroll progress reads window.scrollY against an offset measured on resize,
 *   not getBoundingClientRect every frame.
 * - The pointer light is a fixed gradient moved by transform, not a gradient
 *   repainted at a new centre on every pointer move.
 * - It sleeps once everything has settled, and whenever the section is off
 *   screen. A scroll, the pointer or a resize wakes it.
 */

export type DealCard = {
  /**
   * The card's face. It fills the card, so size type in container units (cqw).
   * It is drawn twice, plain and tinted: colour it with var(--deal-bg),
   * var(--deal-ink) and var(--deal-mute) (with fallbacks) and the tinted copy
   * picks up the light's colours.
   */
  content: ReactNode;
  /** What screen readers hear for this card. */
  label: string;
};

type CardDealProps = {
  cards: DealCard[];
  /** Grid columns on wider screens. Phones get one, full width. */
  columns?: number;
  /** Card height as a share of its width. */
  aspect?: number;
  /** Corner radius, px. */
  radius?: number;
  /** Section height in screens. More is slower. */
  length?: number;
  /** The light the cards fill with in flight, and that glows through the gaps. */
  tint?: string;
  /** Type colour on a card while it is filled with the light. */
  tintInk?: string;
  /** How far the cards curl in flight, degrees across the card. */
  curl?: number;
  /** Share of the screen kept free above and below the grid. */
  headroom?: number;
  footroom?: number;
  /**
   * Layers under the cards. Their wrapper carries --p (scroll progress 0 to 1),
   * --form (how many have landed, 0 to 1) and --pan (px a phone's stack has
   * scrolled up). Only this wrapper's subtree restyles when they change.
   */
  under?: ReactNode;
  /** Layers over the cards (a heading, say), with the same three variables. */
  over?: ReactNode;
  /** Reduced motion: cards are simply there, flat. */
  reduce?: boolean;
  className?: string;
  /** Accessible name for the list of cards. */
  label?: string;
  /**
   * The page colour below the section. The pinned panel's foot fades to it,
   * over the light, so the glow never ends on the panel's straight bottom edge.
   */
  fadeTo?: string;
};

const SEG = 12;
const HALF = SEG / 2;
const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** A card face, plain, with the tinted copy over it. */
function Face({ card }: { card: DealCard }): React.ReactElement {
  return (
    <>
      <div className="absolute inset-0">{card.content}</div>
      <div
        data-tint
        className="absolute inset-0"
        style={
          {
            opacity: 0,
            "--deal-bg": "var(--deal-tint)",
            "--deal-ink": "var(--deal-tint-ink)",
            "--deal-mute": "color-mix(in srgb, var(--deal-tint-ink) 72%, transparent)",
          } as CSSProperties
        }
      >
        {card.content}
      </div>
      <span data-shade className="pointer-events-none absolute inset-0 bg-[#040a26]" style={{ opacity: 0 }} />
    </>
  );
}

/** One strip of a card: its slice of the face, and the next strip hinged on its far edge. */
function Strip({ card, side, k }: { card: DealCard; side: 1 | -1; k: number }): React.ReactElement {
  const a = side > 0 ? 0.5 + k / SEG : 0.5 - (k + 1) / SEG;
  const b = 1 - a - 1 / SEG;
  // Each slice overlaps its neighbours by a pixel, so no hairline shows between them.
  const pct = (v: number): string => `calc(${(v * 100).toFixed(3)}% - 1px)`;
  return (
    <div
      data-strip={side > 0 ? "r" : "l"}
      data-k={k}
      className="absolute top-0 h-full [transform-style:preserve-3d]"
      style={{
        width: k === 0 ? `${100 / SEG}%` : "100%",
        ...(side > 0
          ? { left: k === 0 ? "50%" : "100%", transformOrigin: "0 50%" }
          : { right: k === 0 ? "50%" : "100%", transformOrigin: "100% 50%" }),
      }}
    >
      <div
        className="absolute top-0 h-full overflow-hidden"
        style={{
          left: `${(-a * SEG * 100).toFixed(3)}%`,
          width: `${SEG * 100}%`,
          borderRadius: "var(--deal-radius)",
          clipPath: `inset(0 ${pct(b)} 0 ${pct(a)})`,
        }}
      >
        <Face card={card} />
      </div>
      {k + 1 < HALF && <Strip card={card} side={side} k={k + 1} />}
    </div>
  );
}

type CardEls = {
  root: HTMLDivElement;
  strips: HTMLDivElement;
  flat: HTMLDivElement;
  /** Strips by side, index k from the centre out. */
  r: HTMLDivElement[];
  l: HTMLDivElement[];
  tints: HTMLElement[];
  shadesR: HTMLElement[];
  shadesL: HTMLElement[];
  flatTint: HTMLElement;
  /** Last written state, so a settled card costs nothing. */
  last: string;
};

export function CardDeal({
  cards,
  columns = 2,
  aspect = 0.6,
  radius = 24,
  length = 3.2,
  tint = "#7b61ff",
  tintInk = "#ffffff",
  curl = 100,
  headroom = 0.16,
  footroom = 0.12,
  under,
  over,
  reduce = false,
  className = "",
  label,
  fadeTo = "#030712",
}: CardDealProps): React.ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const settings = useRef({ columns, aspect, length, curl, headroom, footroom, reduce });
  useEffect(() => {
    settings.current = { columns, aspect, length, curl, headroom, footroom, reduce };
  });

  useEffect(() => {
    const sec = sectionRef.current;
    const pane = paneRef.current;
    if (!sec || !pane) return;
    const light = pane.querySelector<HTMLDivElement>("[data-light]");
    const layers = [...pane.querySelectorAll<HTMLDivElement>("[data-deal-layer]")];
    const els: CardEls[] = [...pane.querySelectorAll<HTMLDivElement>("[data-card]")].map((root) => {
      const strips = root.querySelector<HTMLDivElement>("[data-strips]")!;
      const flat = root.querySelector<HTMLDivElement>("[data-flat]")!;
      const bySide = (s: "r" | "l"): HTMLDivElement[] =>
        [...strips.querySelectorAll<HTMLDivElement>(`[data-strip="${s}"]`)].sort(
          (x, y) => Number(x.dataset.k) - Number(y.dataset.k),
        );
      const r = bySide("r");
      const l = bySide("l");
      const own = (strip: HTMLDivElement, sel: string): HTMLElement =>
        strip.querySelector<HTMLElement>(`:scope > div > ${sel}`)!;
      return {
        root,
        strips,
        flat,
        r,
        l,
        tints: [...r, ...l].map((s) => own(s, "[data-tint]")),
        shadesR: r.map((s) => own(s, "[data-shade]")),
        shadesL: l.map((s) => own(s, "[data-shade]")),
        flatTint: flat.querySelector<HTMLElement>("[data-tint]")!,
        last: "",
      };
    });
    const n = els.length;

    let raf = 0;
    let running = false;
    let visible = false;
    let then = performance.now();
    let P = -1;
    let W = 0;
    let H = 0;
    let secTop = 0;
    let secH = 0;
    let size = { w: 0, h: 0 };
    let grid: { x: number; y: number }[] = [];
    let overflow = 0;
    let side: number[] = [];
    let box = { y: 0, h: 0 };
    let lastLayers = "";
    const glow = { x: 0, y: 0, tx: 0, ty: 0 };

    const layout = (): void => {
      W = pane.clientWidth;
      H = pane.clientHeight;
      const s = settings.current;
      const phone = W < 640;
      const cols = phone ? 1 : Math.min(s.columns, n);
      const rows = Math.ceil(n / cols);
      const gap = phone ? 14 : Math.min(22, Math.max(12, W * 0.014));
      const availW = Math.min(W * 0.9, 1100);
      const availH = H * (1 - s.headroom - s.footroom);
      const w = phone
        ? Math.min(availW, 520)
        : Math.min((availW - gap * (cols - 1)) / cols, (availH - gap * (rows - 1)) / rows / s.aspect);
      size = { w, h: w * s.aspect };
      const totalW = cols * w + (cols - 1) * gap;
      const totalH = rows * size.h + (rows - 1) * gap;
      overflow = Math.max(0, totalH - availH);
      const top = H * s.headroom + Math.max(0, (availH - totalH) / 2) - H / 2;
      side = els.map((_, i) => (cols === 1 ? (i % 2 ? 1 : -1) : i % cols < cols / 2 ? -1 : 1));
      grid = els.map((_, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        return { x: -totalW / 2 + c * (w + gap) + w / 2, y: top + r * (size.h + gap) + size.h / 2 };
      });
      box = { y: top, h: totalH };
      for (const el of els) {
        el.root.style.width = `${w}px`;
        el.root.style.height = `${size.h}px`;
        el.root.style.margin = `${-size.h / 2}px 0 0 ${-w / 2}px`;
        el.last = "";
      }
      pane.style.perspective = `${Math.max(900, W * 1.1)}px`;
      sec.style.height = `calc(${s.length} * 100svh + ${Math.round(overflow * 1.6)}px)`;
      const r = sec.getBoundingClientRect();
      secTop = r.top + window.scrollY;
      secH = r.height;
    };

    const frame = (now: number): void => {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      const s = settings.current;
      const reduced = s.reduce;

      const target = reduced ? 1 : clamp((window.scrollY - secTop) / Math.max(1, secH - H));
      P = P < 0 ? target : P + (target - P) * (1 - Math.exp(-dt * 7));

      // One card after another: each starts STEP after the last and takes
      // FLIGHT to land, so two are usually in the air at once.
      const START = 0.04;
      const FLIGHT = n > 1 ? (0.8 - START) / (1 + (n - 1) * 0.32) : 0.76;
      const STEP = FLIGHT * 0.32;
      const pt = clamp((P - (START + FLIGHT * 0.8)) / (0.95 - (START + FLIGHT * 0.8)));
      const pan = overflow * smooth(pt);

      let landed = 0;
      els.forEach((el, i) => {
        const g = { x: grid[i].x, y: grid[i].y - pan };
        const sd = side[i];
        const run = reduced ? 9 : (P - START - i * STEP) / FLIGHT;
        const t = clamp(run);
        const fill = reduced ? 0 : smooth(clamp(t / 0.55)) * (1 - smooth(clamp((run - 0.95) / 0.4)));
        landed += smooth(clamp((t - 0.6) / 0.4)) / n;

        // Skip the writes entirely for a card whose pose has not changed.
        const key = `${t.toFixed(4)}|${fill.toFixed(3)}|${pan.toFixed(1)}`;
        if (key === el.last) return;
        el.last = key;

        if (t <= 0) {
          el.root.style.visibility = "hidden";
          return;
        }
        el.root.style.visibility = "visible";

        const e = 1 - (1 - t) ** 1.45;
        const u = 1 - e;
        const from = { x: g.x + sd * W * 0.2, y: H / 2 + size.h * 0.75 + H * 0.08 };
        const via = { x: g.x + sd * W * 0.03, y: g.y + H * 0.3 };
        const x = u * u * from.x + 2 * u * e * via.x + e * e * g.x;
        const y = u * u * from.y + 2 * u * e * via.y + e * e * g.y;
        const z = Math.sin(Math.PI * t) * 140;
        const v = (1 - t) ** 1.5;
        const rx = 28 * v;
        const ry = -sd * 62 * v ** 1.3;
        const rz = -sd * 58 * v ** 1.2;
        el.root.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;

        // Curled on its inner edge, the side facing the middle of the grid.
        const bend = reduced ? 0 : s.curl * (1 - t) ** 1.2;
        const flat = bend < 0.25;
        el.strips.style.visibility = flat ? "hidden" : "visible";
        el.flat.style.visibility = flat ? "visible" : "hidden";

        // How much the whole card faces away from the viewer.
        const face = Math.cos((ry * Math.PI) / 180) * Math.cos((rx * Math.PI) / 180);
        const tilt = 0.35 * (1 - face * face);

        if (flat) {
          el.flatTint.style.opacity = fill.toFixed(3);
          return;
        }
        const inner = bend / HALF;
        const outer = (bend * 0.08) / HALF;
        const right = sd < 0 ? inner : outer;
        const left = sd < 0 ? outer : inner;
        for (let k = 0; k < HALF; k++) {
          const m = k === 0 ? 0.5 : 1;
          el.r[k].style.transform = `rotateY(${(right * m).toFixed(3)}deg)`;
          el.l[k].style.transform = `rotateY(${(-left * m).toFixed(3)}deg)`;
          // Shade grows with how far this strip has turned from the card's plane.
          const turnR = right * (k + 0.5);
          const turnL = left * (k + 0.5);
          // Capped where the original capped its edge shading, so a strip seen
          // side on darkens without reading as a gap in the card.
          el.shadesR[k].style.opacity = Math.min(0.32, tilt + turnR / 360).toFixed(3);
          el.shadesL[k].style.opacity = Math.min(0.32, tilt + turnL / 360).toFixed(3);
        }
        const f = fill.toFixed(3);
        for (const tEl of el.tints) tEl.style.opacity = f;
      });

      // The layers that read progress: three numbers on their own wrappers.
      const lk = `${P.toFixed(4)}|${landed.toFixed(3)}|${pan.toFixed(1)}`;
      if (lk !== lastLayers) {
        lastLayers = lk;
        for (const layer of layers) {
          layer.style.setProperty("--p", P.toFixed(4));
          layer.style.setProperty("--form", landed.toFixed(3));
          layer.style.setProperty("--pan", pan.toFixed(1));
        }
      }

      // The light behind the grid follows the pointer once the cards are down.
      const kk = 1 - Math.exp(-dt * 6);
      glow.x += (glow.tx - glow.x) * kk;
      glow.y += (glow.ty - glow.y) * kk;
      if (light) {
        // Eases out as the section lets go of the screen, so nothing bright is
        // left at the panel's edge when the page below scrolls in.
        const release = 1 - smooth(clamp((P - 0.9) / 0.1));
        light.style.opacity = (landed * release).toFixed(3);
        light.style.transform = `translate3d(${glow.x.toFixed(1)}px, ${glow.y.toFixed(1)}px, 0)`;
      }

      const moving = Math.abs(target - P) > 1e-4 || Math.abs(glow.tx - glow.x) + Math.abs(glow.ty - glow.y) > 0.5;
      if (visible && moving) raf = requestAnimationFrame(frame);
      else running = false;
    };

    const wake = (): void => {
      if (running || !visible) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) wake();
      },
      { rootMargin: "100px" },
    );
    io.observe(sec);
    window.addEventListener("scroll", wake, { passive: true });

    layout();
    const ro = new ResizeObserver(() => {
      layout();
      wake();
    });
    ro.observe(pane);
    ro.observe(document.body);

    const onMove = (e: PointerEvent): void => {
      const b = pane.getBoundingClientRect();
      glow.tx = e.clientX - b.left - b.width / 2;
      glow.ty = e.clientY - b.top - b.height / 2;
      wake();
    };
    const onLeave = (): void => {
      glow.tx = 0;
      glow.ty = box.y + box.h / 2;
      wake();
    };
    onLeave();
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (fine) {
      pane.addEventListener("pointermove", onMove);
      pane.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", wake);
      pane.removeEventListener("pointermove", onMove);
      pane.removeEventListener("pointerleave", onLeave);
    };
  }, [cards.length]);

  const layerVars = { "--p": 0, "--form": 0, "--pan": 0 } as CSSProperties;

  return (
    <section
      ref={sectionRef}
      className={`relative ${className}`}
      style={{ height: `calc(${length} * 100svh)` }}
      aria-label={label}
    >
      <div
        ref={paneRef}
        className="sticky top-0 h-svh overflow-hidden"
        style={
          {
            "--deal-tint": tint,
            "--deal-tint-ink": tintInk,
            "--deal-radius": `${radius}px`,
          } as CSSProperties
        }
      >
        <div data-deal-layer className="absolute inset-0" style={layerVars}>
          {under}
        </div>
        {/* The light behind the grid: a fixed gradient, moved, never repainted. */}
        <div
          data-light
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 will-change-transform"
          style={{
            width: "68vmax",
            height: "68vmax",
            margin: "-34vmax 0 0 -34vmax",
            opacity: 0,
            background: `radial-gradient(closest-side, color-mix(in srgb, ${tint} 90%, white) 0%, color-mix(in srgb, ${tint} 45%, transparent) 54%, transparent 100%)`,
          }}
        />
        {/*
          The foot. The panel is sticky with overflow hidden, so whatever glows
          near its bottom was cut by a straight line where the page below
          begins. This fades the light and the layers under it to the page
          colour first. Under the cards, so they are untouched.
        */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[30svh]"
          style={{ background: `linear-gradient(180deg, transparent 0%, color-mix(in srgb, ${fadeTo} 55%, transparent) 45%, ${fadeTo} 100%)` }}
        />
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0 [transform-style:preserve-3d]">
          {cards.map((card, i) => (
            <div
              key={card.label}
              data-card={i}
              className="absolute left-0 top-0 will-change-transform [transform-style:preserve-3d]"
              style={{ visibility: "hidden" }}
            >
              {/* Bent, the card is a chain of strips. Flat, it is one face, so no seam shows. */}
              <div data-strips className="absolute inset-0 [transform-style:preserve-3d]">
                <Strip card={card} side={1} k={0} />
                <Strip card={card} side={-1} k={0} />
              </div>
              <div
                data-flat
                className="absolute inset-0 overflow-hidden"
                style={{ borderRadius: "var(--deal-radius)", visibility: "hidden" }}
              >
                <Face card={card} />
              </div>
            </div>
          ))}
        </div>
        <div data-deal-layer className="pointer-events-none absolute inset-0" style={layerVars}>
          {over}
        </div>
        <ol className="sr-only">
          {cards.map((c) => (
            <li key={c.label}>{c.label}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default CardDeal;
