"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { GlowingText } from "@/components/ui/glowing-text";
import { ClientLogo } from "@/components/sections/client-wall/client-logo";
import type { ClientLogo as ClientLogoData } from "@/components/sections/client-wall/client-wall.config";
import { GLASS_WALL, clientGlassWall, type ClientGlassWallContent } from "./client-glass-wall.config";
import { LAG, MAX_LAG, REF_FPS, handOff, settleFrames } from "./glass-wall-motion";
import "./client-glass-wall.css";

/**
 * Glass client wall: client logos on a staggered wall of glass cards that
 * hands the centre to the next card every few seconds.
 *
 * Native rebuild of the 21st.dev Assistant Wall (Louis Studios). The motion
 * is the source's, from its measured tables (glass-wall-motion.ts). The way
 * it is drawn is rebuilt, because the source cannot hold 60fps on this site:
 *
 * - **No per-frame repaints.** Every frame the source rewrote 52 SVG gradient
 *   stops per card for its rim light, moved a stage-sized gradient field
 *   through each card's background-position, and set an SVG blur radius on
 *   each moving card. All three repaint. Here the rim, the glass and the blur
 *   are painted once; a frame writes one transform per card and, while a card
 *   is moving, one opacity on its pre-blurred copy. Compositor work only.
 * - **Asleep between hand-offs.** The source ran its loop forever. Here the
 *   loop runs for the 4 to 5 seconds a hand-off takes and then stops until a
 *   timer wakes it for the next one. Off screen or in a hidden tab, it does
 *   not wake at all.
 * - **Hover is CSS.** The source eased a hover value in the frame loop, so the
 *   loop could never sleep under a resting pointer. Here hover is a transition.
 *   Like the source, hovering does not stop the wall: the section is full
 *   bleed, so a pause on hover would mean a pointer resting anywhere on it
 *   stops the wall for good.
 * - **No backdrop-filter, no WebGL, no canvas.** The source used none either;
 *   kept that way.
 * - **One unit system.** Measured in "stage px" on a fixed-height stage scaled
 *   to the section, like the source, so the motion tables apply unchanged at
 *   any size. The focus card sits centred, below the heading.
 *
 * Reveal: the wall rises in, card by card from the focus outwards, the first
 * time the section comes into view, which on /portfolio is the moment the
 * work ribbon above lets go of the screen. The first hand-off follows shortly
 * after.
 */

// ---------- geometry, stage px ----------
const STAGE_H = 864;
const CW = 340;
const CH = 380;
const COLP = 408;
const ROWP = 446;
const ODD = -ROWP / 2;
/** Where the logo well ends and the name row starts. */
const WELL_H = 262;
const HAIR_Y = 312;
const NAME_Y = 328;
/** Stage px left of a move below which it is folded and snapped: too small to see. */
const SETTLE_EPS = 0.35;
/**
 * The glide's long tail moves the wall by a fraction of a pixel a frame. Below
 * this speed (stage px per reference frame, for the fastest card) the loop
 * writes at most every TAIL_MS, the light beams' 24 updates a second: a
 * step of under a pixel cannot be seen, and between steps the compositor
 * has nothing to redraw.
 */
const TAIL_SPEED = 0.9;
const TAIL_MS = 1000 / 24;

type Cell = { c: number; r: number; key: string };
type Move = { t0: number; dx: number; dy: number; bx: number; by: number; done: number };
type CardEls = { root: HTMLDivElement; content: HTMLDivElement | null; ghost: HTMLDivElement | null; op: number };
type Geo = { s: number; wr: number; hr: number; cx: number; cy: number; wide: boolean; hideTop: number };

const isOdd = (c: number): boolean => Math.abs(c) % 2 === 1;
const cellX = (c: number): number => c * COLP;
const cellY = (c: number, r: number): number => r * ROWP + (isOdd(c) ? ODD : 0);
const mod = (a: number, n: number): number => ((a % n) + n) % n;
const px = (v: number): string => `${v.toFixed(2)}px`;

/**
 * Which client a cell shows. The source's rule: the first third of the list
 * cycles through the centre column (and the other even columns), the second
 * third fills the columns to the right, the last third those to the left. So
 * the strongest logos, first in client-wall.config.ts, are the ones the wall
 * hands the centre to.
 */
function pickClient(n: number, c: number, r: number): number {
  if (!n) return -1;
  const g = Math.ceil(n / 3);
  const centre: [number, number] = [0, g];
  const right: [number, number] = n > g ? [g, Math.min(n, 2 * g)] : centre;
  const left: [number, number] = n > 2 * g ? [2 * g, n] : right;
  const [a, b] = !isOdd(c) ? centre : c > 0 ? right : left;
  return a + mod(r + (isOdd(c) ? 0 : Math.trunc(c / 2)), b - a);
}

function geometry(w: number, h: number): Geo {
  const wide = w >= GLASS_WALL.wideAbovePx;
  const share = wide ? GLASS_WALL.cardShare.wide : GLASS_WALL.cardShare.narrow;
  const s = Math.max(0.2, Math.min(h / STAGE_H, (w * share) / CW));
  const wr = w / s;
  const hr = h / s;
  // The heading's scrim is solid page colour over the top of the section.
  // Cards wholly under it are never seen, so not drawn.
  const hideTop = hr * (wide ? GLASS_WALL.hiddenTop.wide : GLASS_WALL.hiddenTop.narrow);
  const f = wide ? GLASS_WALL.focus.wide : GLASS_WALL.focus.narrow;
  return { s, wr, hr, cx: wr * f.x, cy: hr * f.y, wide, hideTop };
}

/** A card's face: the logo in its well, then the name and the card's number. */
function Face({ client, n }: { client: ClientLogoData; n: number }) {
  return (
    <>
      <div className="cgw-well" style={{ height: WELL_H, aspectRatio: "auto" }}>
        <ClientLogo client={client} />
      </div>
      <div className="cgw-hair" style={{ top: HAIR_Y }} />
      <div className="cgw-name" style={{ top: NAME_Y }}>
        {client.name}
      </div>
      <div className="cgw-index" style={{ top: NAME_Y }}>
        {String(n).padStart(2, "0")}
      </div>
    </>
  );
}

type ClientGlassWallProps = { content?: ClientGlassWallContent; className?: string };

export function ClientGlassWall({ content = clientGlassWall, className }: ClientGlassWallProps) {
  if (!GLASS_WALL.enabled || content.clients.length === 0) return null;
  return <Wall content={content} className={className} />;
}

function Wall({ content, className }: Required<Pick<ClientGlassWallProps, "content">> & { className?: string }) {
  const reduce = useReducedMotionSafe();
  const clients = content.clients;
  const n = clients.length;
  const blurId = `cgw-blur-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1440, h: 900 });
  const [cells, setCells] = useState<Cell[]>([]);
  const [revealed, setRevealed] = useState(false);
  const geo = geometry(size.w, size.h);
  const geoRef = useRef(geo);

  const els = useRef(new Map<string, CardEls>());
  const st = useRef({
    clock: 0,
    last: 0,
    running: false,
    raf: 0,
    timer: 0 as ReturnType<typeof setTimeout> | 0,
    revealed: false,
    moves: [] as Move[],
    base: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    focus: { c: 0, r: 0 },
    nextAuto: Infinity,
    cellKey: "",
    vmax: 0,
    drawnAt: 0,
  });
  const reduceRef = useRef(reduce);

  // ---- size
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize((p) => (p.w === r.width && p.h === r.height ? p : { w: r.width, h: r.height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Cells the wall needs to cover the stage, across every offset a running move passes through. */
  const neededCells = useCallback((): Cell[] => {
    const S = st.current;
    const g = geoRef.current;
    const left = -g.cx - CW;
    const right = g.wr - g.cx + CW;
    const top = -g.cy + g.hideTop - CH;
    const bottom = g.hr - g.cy + CH;
    const offs = [S.base, S.target, ...S.moves.map((m) => ({ x: m.bx, y: m.by }))];
    const xs = offs.map((o) => o.x);
    const ys = offs.map((o) => o.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const out: Cell[] = [];
    const c0 = Math.floor((left - maxX) / COLP);
    const c1 = Math.ceil((right - minX) / COLP);
    for (let c = c0; c <= c1; c++) {
      const x = cellX(c);
      if (x + maxX + CW / 2 < left + CW || x + minX - CW / 2 > right - CW) continue;
      const oy = isOdd(c) ? ODD : 0;
      const r0 = Math.floor((top - maxY - oy) / ROWP);
      const r1 = Math.ceil((bottom - minY - oy) / ROWP);
      for (let r = r0; r <= r1; r++) out.push({ c, r, key: `${c}:${r}` });
    }
    return out;
  }, []);

  /** Lay the wall out for the current clock. Returns true while a hand-off is still running. */
  const frame = useCallback((): boolean => {
    const S = st.current;
    const g = geoRef.current;
    const reduced = reduceRef.current;
    const fps = REF_FPS * Math.max(0.05, GLASS_WALL.speed);

    if (!reduced && S.revealed) {
      let guard = 0;
      while (S.clock >= S.nextAuto && guard++ < 8) {
        const t0 = S.nextAuto;
        S.focus = { c: S.focus.c, r: S.focus.r + 1 };
        const dx = -(cellX(S.focus.c) + S.target.x);
        const dy = -(cellY(S.focus.c, S.focus.r) + S.target.y);
        S.moves.push({ t0, dx, dy, bx: S.target.x, by: S.target.y, done: settleFrames(Math.hypot(dx, dy), SETTLE_EPS) });
        S.target = { x: S.target.x + dx, y: S.target.y + dy };
        S.nextAuto += GLASS_WALL.interval;
      }
    }

    while (S.moves.length) {
      const m = S.moves[0];
      if (reduced || (S.clock - m.t0) * fps > m.done) {
        S.base = { x: S.base.x + m.dx, y: S.base.y + m.dy };
        S.moves.shift();
      } else break;
    }

    const need = neededCells();
    const key = need.map((c) => c.key).join("|");
    if (key !== S.cellKey) {
      S.cellKey = key;
      setCells(need);
    }

    const pos = (c: number, r: number, clock: number): [number, number] => {
      let x = cellX(c) + S.base.x;
      let y = cellY(c, r) + S.base.y;
      for (const m of S.moves) {
        const len = Math.hypot(m.dx, m.dy) || 1;
        const pxs = cellX(c) + m.bx;
        const pys = cellY(c, r) + m.by;
        // How far behind the leading edge of the motion this card sits: the
        // further back, the later it leaves. This is the source's stagger.
        const behind = -(pxs * m.dx + pys * m.dy) / len;
        const d = Math.max(-24, Math.min(MAX_LAG, (LAG * behind) / ROWP));
        const k = handOff((clock - m.t0) * fps, d);
        x += m.dx * k;
        y += m.dy * k;
      }
      return [x, y];
    };

    const dt = 0.5 / fps;
    const blur = GLASS_WALL.motionBlur && !reduced;
    let vmax = 0;
    for (const cell of need) {
      const e = els.current.get(cell.key);
      if (!e) continue;
      const [x, y] = pos(cell.c, cell.r, S.clock);
      e.root.style.transform = `translate3d(${px(g.cx + x - CW / 2)}, ${px(g.cy + y - CH / 2)}, 0)`;
      let v = 0;
      if (S.moves.length) {
        const [x0, y0] = pos(cell.c, cell.r, S.clock - dt);
        // Stage px per reference frame, the unit the source's blur was tuned in.
        v = Math.hypot(x - x0, y - y0) * 2;
        if (v > vmax) vmax = v;
      }
      if (blur && e.ghost && e.content) {
        const op = Math.min(1, Math.max(0, (v - 3) / 14));
        if (Math.abs(op - e.op) > 0.02 || (op === 0 && e.op !== 0)) {
          e.op = op;
          e.ghost.style.opacity = op ? op.toFixed(3) : "0";
        }
      }
    }
    S.vmax = vmax;
    return S.moves.length > 0;
  }, [neededCells]);

  const frameRef = useRef(frame);

  // ---- the loop: runs during a hand-off, sleeps on a timer between them
  const loop = useRef({
    sync: (now: number) => {
      const S = st.current;
      if (S.running) S.clock += Math.max(0, now - S.last) / 1000;
      S.last = now;
    },
    tick: (now: number) => {
      const S = st.current;
      S.raf = 0;
      loop.current.sync(now);
      // In the glide's slow tail, step at 24 a second rather than every frame.
      if (S.moves.length && S.vmax < TAIL_SPEED && now - S.drawnAt < TAIL_MS && S.clock < S.nextAuto) {
        S.raf = requestAnimationFrame(loop.current.tick);
        return;
      }
      S.drawnAt = now;
      const active = frameRef.current();
      if (active && S.running) S.raf = requestAnimationFrame(loop.current.tick);
      else loop.current.schedule();
    },
    kick: () => {
      const S = st.current;
      if (!S.running || S.raf) return;
      if (S.timer) {
        clearTimeout(S.timer);
        S.timer = 0;
      }
      S.raf = requestAnimationFrame(loop.current.tick);
    },
    schedule: () => {
      const S = st.current;
      if (S.timer) clearTimeout(S.timer);
      S.timer = 0;
      if (!S.running || !Number.isFinite(S.nextAuto) || reduceRef.current) return;
      loop.current.sync(performance.now());
      const ms = Math.max(0, (S.nextAuto - S.clock) * 1000);
      S.timer = setTimeout(() => {
        S.timer = 0;
        loop.current.kick();
      }, ms);
    },
    pause: () => {
      const S = st.current;
      loop.current.sync(performance.now());
      S.running = false;
      if (S.raf) cancelAnimationFrame(S.raf);
      if (S.timer) clearTimeout(S.timer);
      S.raf = 0;
      S.timer = 0;
    },
    resume: () => {
      const S = st.current;
      if (S.running) return;
      S.running = true;
      S.last = performance.now();
      loop.current.kick();
    },
  });

  // ---- running only while on screen and the tab is visible
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let inView = false;
    let tabVisible = document.visibilityState !== "hidden";
    const apply = () => (inView && tabVisible ? loop.current.resume() : loop.current.pause());
    const io = new IntersectionObserver((entries) => {
      inView = entries[entries.length - 1].isIntersecting;
      apply();
    });
    io.observe(el);
    const onVis = () => {
      tabVisible = document.visibilityState !== "hidden";
      apply();
    };
    document.addEventListener("visibilitychange", onVis);
    const L = loop.current;
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      L.pause();
    };
  }, []);

  // ---- reveal once, when a good part of the section is on screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const S = st.current;
        loop.current.sync(performance.now());
        S.revealed = true;
        // The rise takes about 1.3s for the furthest card; hand off after it.
        S.nextAuto = S.clock + 1.3 + GLASS_WALL.firstHandOff;
        setRevealed(true);
        loop.current.schedule();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // A resize or a new set of cells: place everything before paint.
  useLayoutEffect(() => {
    // The loop and the handlers read the latest render's values through refs.
    geoRef.current = geo;
    reduceRef.current = reduce;
    frameRef.current = frame;
    frame();
  });

  // ---- input
  const select = useCallback((c: number, r: number) => {
    const S = st.current;
    loop.current.sync(performance.now());
    const dx = -(cellX(c) + S.target.x);
    const dy = -(cellY(c, r) + S.target.y);
    S.focus = { c, r };
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
      const t0 = reduceRef.current ? S.clock - 1e5 : S.clock;
      S.moves.push({ t0, dx, dy, bx: S.target.x, by: S.target.y, done: settleFrames(Math.hypot(dx, dy), SETTLE_EPS) });
      S.target = { x: S.target.x + dx, y: S.target.y + dy };
    }
    if (S.revealed) S.nextAuto = S.clock + GLASS_WALL.interval;
    if (reduceRef.current) frameRef.current();
    else loop.current.kick();
  }, []);

  const onClick = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>("[data-cell]");
      if (!card) return;
      const [c, r] = (card.dataset.cell ?? "").split(":").map(Number);
      if (Number.isFinite(c) && Number.isFinite(r)) select(c, r);
    },
    [select],
  );

  const card = (cell: Cell) => {
    const i = pickClient(n, cell.c, cell.r);
    const client = clients[i];
    if (!client) return null;
    // Reveal order: from the first focus card (0:0) outwards. Cards mounted
    // after the reveal mount already risen, so their delay never plays.
    const delay = Math.min(0.55, 0.09 * (Math.abs(cell.c) + Math.abs(cell.r)));
    return (
      <div
        key={cell.key}
        data-cell={cell.key}
        className="cgw-card"
        style={{ width: CW, height: CH }}
        ref={(el) => {
          if (el) {
            els.current.set(cell.key, {
              root: el,
              content: el.querySelector<HTMLDivElement>(".cgw-content"),
              ghost: el.querySelector<HTMLDivElement>(".cgw-ghost"),
              op: 0,
            });
          } else els.current.delete(cell.key);
        }}
      >
        <div className="cgw-in" style={{ "--d": `${delay.toFixed(2)}s` } as CSSProperties}>
          <div className="cgw-lift">
            <div className="cgw-glass" />
            <div className="cgw-sheen" />
            <div className="cgw-rim" />
            <div className="cgw-content">
              <Face client={client} n={i + 1} />
            </div>
            {GLASS_WALL.motionBlur ? (
              <div className="cgw-ghost" style={{ filter: `url(#${blurId})` }}>
                <div className="cgw-glass" />
                <div className="cgw-sheen" />
                <div className="cgw-rim" />
                <Face client={client} n={i + 1} />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  };

  const bloomX = `${Math.min(96, (geo.cx / geo.wr) * 100 + 16).toFixed(1)}%`;
  const bloomX2 = `${((geo.cx / geo.wr) * 100 - 8).toFixed(1)}%`;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="client-glass-wall-heading"
      data-cgw-in={revealed || reduce ? "on" : "off"}
      className={cn("relative isolate h-[clamp(44rem,112svh,60rem)] w-full overflow-hidden bg-[#030712] text-white lg:h-[clamp(48rem,120svh,76rem)]", className)}
    >
      {/* The wall. Decorative motion over content the list below states in text. */}
      <div
        ref={stageRef}
        className="cgw-stage"
        aria-hidden
        onClick={onClick}
      >
        <div
          className="cgw-space"
          style={{ width: geo.wr, height: geo.hr, transform: `scale(${geo.s})` }}
        >
          <div className="cgw-backdrop" style={{ "--cgw-bx": bloomX, "--cgw-bx2": bloomX2 } as CSSProperties} />
          {cells.map(card)}
        </div>
        {/* One static vertical blur for every card's copy. Painted once per card, never animated:
            the copy is the whole card, glass and all, so at full opacity it covers the sharp one. */}
        <svg width="0" height="0" className="absolute" focusable="false">
          <filter id={blurId} x="-10%" y="-30%" width="120%" height="160%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation="0 7" />
          </filter>
        </svg>
      </div>

      {/* Scrims, all page colour. Top: solid under the heading, then falling
          away to the wall. Bottom: the wall dissolves to solid before the
          section ends, so nothing of it meets the section below. Sides: a
          soft vignette so the outer columns trail off rather than stop. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-[56%] bg-[linear-gradient(180deg,#030712_0%,#030712_58%,rgb(3_7_18/0.9)_74%,rgb(3_7_18/0)_100%)] lg:h-[44%] lg:bg-[linear-gradient(180deg,#030712_0%,#030712_54%,rgb(3_7_18/0.9)_70%,rgb(3_7_18/0)_100%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[26%] bg-[linear-gradient(0deg,#030712_0%,#030712_22%,rgb(3_7_18/0.75)_55%,rgb(3_7_18/0)_100%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-[14%] bg-[linear-gradient(90deg,#030712,rgb(3_7_18/0))]" />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-[1] w-[14%] bg-[linear-gradient(270deg,#030712,rgb(3_7_18/0))]" />

      <div className="pointer-events-none relative z-[2] mx-auto flex max-w-[44rem] flex-col items-center px-[clamp(1.25rem,6vw,3rem)] pt-[clamp(3.5rem,8svh,6rem)] text-center">
        <GlowingText
          as="h2"
          id="client-glass-wall-heading"
          trigger="view"
          lines={content.lines}
          accentLines={[content.lines.length - 1]}
          leading={1.02}
          color="#f4f3ff"
          centred
          className="pointer-events-auto m-0 text-[clamp(2.8rem,11vw,4.25rem)] lg:text-[clamp(3.6rem,5.2vw,6rem)]"
        />
        <p className="pointer-events-auto mt-4 max-w-[30rem] text-[0.95rem] leading-relaxed text-white/60 lg:mt-5 lg:text-base">{content.sub}</p>
        <ul className="sr-only">
          {clients.map((c) => (
            <li key={c.name}>{c.name}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
