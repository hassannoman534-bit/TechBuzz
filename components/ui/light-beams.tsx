"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { USE_LIGHT_BEAMS } from "@/lib/feature-flags";
import "./light-beams.css";

/**
 * Soft diagonal shafts of light drifting up behind a section.
 *
 * Native rebuild of the 21st.dev BeamsBackground. The look is the source's:
 * tall leaning beams in the cyan to violet range, rising slowly and breathing
 * as they go. Everything about how it is drawn is different, because the
 * source cannot hold 60fps on this site:
 *
 * - **No canvas, no per-frame drawing.** The source cleared a full window
 *   canvas and redrew every beam every frame through `ctx.filter = "blur(35px)"`,
 *   which is the most expensive thing a 2D context can do, then blurred the
 *   whole canvas again with a CSS filter. Here each beam is an element whose
 *   gradient is painted once; the browser only moves it (translate) and fades
 *   it (opacity), on the compositor thread, with the main thread asleep.
 * - **24 updates a second, not 60.** A soft shaft drifting 43px a second
 *   moves under 2px a step, which cannot be seen, and between steps the
 *   compositor has nothing to redraw. That is what keeps the rest of the page
 *   at 60fps around it. Measured: see light-beams.css.
 * - **No backdrop-filter.** The source laid a full screen
 *   `backdrop-filter: blur(50px)` over the beams. Large blurred layers are
 *   ruled out on this site for measured cause (the footer cost 33ms frames
 *   against 16.7). The ellipse falloff gives the softness without it.
 * - **Sized to its section, pinned per viewport.** The source sized itself to
 *   the window and recreated its beams on every resize, with `ctx.scale`
 *   compounding each time, so a few resizes left it drawn at several times its
 *   size. Here the layer fills its section and a sticky stage keeps one
 *   viewport of beams in view as a long section scrolls past.
 * - **Sleeps off screen**, through one IntersectionObserver.
 * - **Reduced motion gets a still field**, which the source did not have.
 * - **Deterministic.** The source randomised beams on mount, which on a
 *   server rendered page means the markup cannot match on hydration. The
 *   beams are a fixed table below, so it renders on the server.
 * - **No `motion` dependency.** The source pulled in motion/react for one
 *   looping opacity; the site already runs framer-motion and needs neither
 *   here.
 *
 * Costs no WebGL context.
 *
 * Use it inside a `relative isolate` parent whose sections are transparent:
 * it sits at z -10, under the content and over the parent's own background.
 */

type Beam = {
  /** Centre, as a share of the stage width. */
  x: number;
  /** Width of the shaft, in vw before the clamp. */
  w: number;
  /** Lean, in degrees. The source's range was -35 to -25. */
  a: number;
  /** Colour as "r g b". */
  c: string;
  /** Peak alpha at the centre of the shaft. */
  peak: number;
  /** Seconds for one rise. */
  d: number;
  /** Start offset, as a share of the rise, so the field is full on first paint. */
  phase: number;
  /** Seconds for one breath. */
  pd: number;
  /** Where the beam parks under reduced motion, as a translate percentage. */
  rest: number;
};

const ION = "34 216 255";
const BLUE = "91 124 255";
const VIOLET = "123 97 255";

/*
  Seven beams, the brand's three accents in the source's own 190 to 260 hue
  range. Ion is the brightest of the three on a dark page, so it carries the
  lowest peak. The first four are the ones a phone keeps, so they spread
  across the width on their own.

  Why seven and not the source's thirty, or the twelve this started with:
  every moving shaft is composited every frame, and the cost is the area
  drawn. Measured in the sandbox's software compositor at 1920x1080, idle
  on /careers: twelve doubled the frame time (33ms, 60 slow frames in 3s),
  six to eight held 16.7ms. Shorter shafts (130svh, not 170) and a narrower
  cap cut the area again. A real GPU has far more room; this is the budget
  that holds even without one.
*/
const BEAMS: Beam[] = [
  { x: 0.12, w: 9, a: -30, c: VIOLET, peak: 0.36, d: 52, phase: 0.1, pd: 5.2, rest: -22 },
  { x: 0.5, w: 11, a: -27, c: BLUE, peak: 0.32, d: 60, phase: 0.55, pd: 6.4, rest: 8 },
  { x: 0.88, w: 9, a: -33, c: ION, peak: 0.24, d: 47, phase: 0.3, pd: 4.6, rest: -6 },
  { x: 0.31, w: 7, a: -29, c: ION, peak: 0.22, d: 55, phase: 0.78, pd: 5.8, rest: 30 },
  { x: 0.69, w: 10, a: -31, c: VIOLET, peak: 0.34, d: 64, phase: 0.92, pd: 6.9, rest: -36 },
  { x: 0.02, w: 8, a: -26, c: BLUE, peak: 0.3, d: 58, phase: 0.42, pd: 5.0, rest: 40 },
  { x: 0.98, w: 9, a: -34, c: VIOLET, peak: 0.32, d: 50, phase: 0.66, pd: 6.1, rest: 18 },
];

const STRENGTH = { subtle: 0.6, medium: 0.8, strong: 1 } as const;

/** Updates a second for the rise and the breath. See the note in light-beams.css. */
const UPDATES_PER_S = 24;

export type LightBeamsProps = {
  /** How bright the field is. Under glass or long copy, go subtle. */
  intensity?: keyof typeof STRENGTH;
  /** The colour the beams fade into at the top and bottom of the section. */
  fadeTo?: string;
  /**
   * Park the beams instead of moving them, the reduced-motion field. For a
   * section with backdrop-filter glass over it: a blurred backdrop is
   * recomputed every time what is under it changes, so moving beams under
   * eight blurred folders (/pricing) cost every frame. Still, it is painted
   * once.
   */
  still?: boolean;
  className?: string;
};

export function LightBeams(props: LightBeamsProps) {
  // The switch is a module constant, so this is not a conditional hook call:
  // a build either always renders the field or never does.
  return USE_LIGHT_BEAMS ? <LightBeamsField {...props} /> : null;
}

function LightBeamsField({ intensity = "medium", fadeTo = "#030712", still = false, className }: LightBeamsProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Starts idle; the observer reports straight away if it is on screen.
    el.dataset.lbIdle = "";
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) delete el.dataset.lbIdle;
      else el.dataset.lbIdle = "";
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn("lb", className)}
      data-lb-still={still ? "" : undefined}
      style={{ "--lb-k": STRENGTH[intensity], "--lb-fade": fadeTo } as CSSProperties}
    >
      <div className="lb-stage">
        {BEAMS.map((b, i) => (
          <span
            key={i}
            className="lb-beam"
            style={
              {
                "--x": `${b.x * 100}%`,
                "--w": `clamp(5rem, ${b.w}vw, 12rem)`,
                "--a": `${b.a}deg`,
                "--c": b.c,
                "--peak": b.peak,
                "--d": `${b.d}s`,
                // Negative, so each beam starts part way through its rise.
                "--delay": `${(-b.phase * b.d).toFixed(2)}s`,
                "--pd": `${b.pd}s`,
                "--rs": Math.round(b.d * UPDATES_PER_S),
                "--ps": Math.round(b.pd * UPDATES_PER_S),
                "--rest": `${b.rest}%`,
              } as CSSProperties
            }
          />
        ))}
        <span className="lb-fade lb-fade-top" />
        <span className="lb-fade lb-fade-bottom" />
      </div>
    </div>
  );
}

export default LightBeams;
