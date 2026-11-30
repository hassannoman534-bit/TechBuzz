"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { useLenis } from "lenis/react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { useScrollLock } from "@/hooks/useScrollLock";
import { GlassIconReveal } from "@/components/ui/liquid-glass-logo-reveal";
import { ceoMessage, EASE } from "./ceo-message.config";
import { LOGO_REVEAL } from "./logo-reveal.config";

type LogoIntroProps = {
  /** Mount the hero's own WebGL behind the still-opaque plate. */
  onPrewarm: () => void;
  /** Start the plate leaving. */
  onDone: () => void;
};

const { intro } = ceoMessage;
const F = LOGO_REVEAL.field;

/** Where the revealed mark ends up, which the still mark has to match exactly. */
const MARK_PX = LOGO_REVEAL.tileSize * LOGO_REVEAL.logoScale * LOGO_REVEAL.finalScale;

/**
 * Phase 1. The mark revealed in glass, in a pool of light, handing over to the
 * page.
 *
 * ── Why the glass sits in a pool and not on a white page ────────────────────
 *
 * The reveal's canvas is opaque: it writes `uBg` for every pixel outside the
 * tile, and `uBg` is one uniform, not a texture. So whatever colour the glass
 * needs behind it, the canvas paints across the whole screen, and that colour
 * has to stay light, because refraction only shows you what is behind it and on
 * the page void there was nothing to bend. That is the entire history of this
 * component: on #030712 the only lit thing was the rim, so the mark read as a
 * logo in a box, and no amount of tuning moved it.
 *
 * The light field therefore stays and stops being the page. A radial mask is
 * laid over the canvas, clear across the middle where the tile lives and solid
 * `shell` by the edges, so the glass keeps its bright backdrop inside a screen
 * that is the site's own deep blue. The handover at the end is then almost
 * nothing to cross: the plate is already within a few values of #030712
 * everywhere except the pool, and the pool closes before the plate moves.
 *
 * ── Why nothing is ever waited for ──────────────────────────────────────────
 *
 * The still mark used to be a fallback, faded in after `patienceMs` if the
 * reveal had not started. That left two holes. At the top there was a second or
 * more of empty field while the distance field was built, because the fallback
 * was still fading in and the canvas was fading over it with nothing drawn yet.
 * At the bottom the canvas was unmounted the instant it was released while the
 * still mark faded in over 400ms behind it, so the mark blinked out and back.
 *
 * It is not a fallback any more. The mark is drawn under the canvas, at exactly
 * the size the reveal ends on, from the first frame: before the reveal starts
 * it is the thing on screen, during the reveal the opaque canvas covers it, and
 * when the canvas is dropped it is already there, at full opacity, in the right
 * place. Neither hole has anywhere left to open.
 *
 * ── Why the exit is staged ──────────────────────────────────────────────────
 *
 * See LOGO_REVEAL.prewarmMs. The old handover stuttered because the fade and
 * the hero's WebGL setup landed on the same frames. The work now happens behind
 * an opaque plate, and only then does anything move.
 */
export function LogoIntro({ onPrewarm, onDone }: LogoIntroProps): React.ReactElement {
  const reduce = useReducedMotionSafe();
  const lenis = useLenis();

  const glass = LOGO_REVEAL.enabled && !reduce;
  const [released, setReleased] = useState(false);
  const [ready, setReady] = useState(false);
  const handleReady = useCallback(() => setReady(true), []);

  /*
    Hand over in two steps. First the reveal's canvas is dropped and the hero
    is told to build itself, both while the plate is still opaque and hiding
    everything. Only after prewarmMs does the plate begin to leave.
  */
  const finish = useCallback(() => {
    setReleased(true);
    onPrewarm();
    window.setTimeout(onDone, LOGO_REVEAL.prewarmMs);
  }, [onDone, onPrewarm]);

  useEffect(() => {
    if (!glass) {
      const id = window.setTimeout(finish, reduce ? intro.reducedHoldMs : intro.holdMs);
      return () => window.clearTimeout(id);
    }
    const ceiling = window.setTimeout(finish, LOGO_REVEAL.maxHoldMs);
    return () => window.clearTimeout(ceiling);
  }, [finish, glass, reduce]);

  useEffect(() => {
    if (!glass || !ready) return;
    const id = window.setTimeout(finish, LOGO_REVEAL.holdMs);
    return () => window.clearTimeout(id);
  }, [finish, glass, ready]);

  // Locked for as long as this component is mounted (the whole hold), shared
  // with every other overlay's lock so this can't release scroll early just
  // because something else also happens to be open — see useScrollLock.
  useScrollLock(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    lenis?.scrollTo(0, { immediate: true });

    return () => {
      // Measured while the body was locked, so the scroll driven stages below
      // need a fresh measurement before anything scrolls them.
      lenis?.resize();
      window.dispatchEvent(new Event("resize"));
    };
  }, [lenis]);

  const exit = LOGO_REVEAL.exitMs / 1000;

  /*
    The light closes, then the plate goes.

    Everything that is bright, the pool, the canvas and the mark inside it, is
    in one group that fades over the first half of the exit. What is left is a
    plate at `shell`, which is a few values off the page colour, crossfading the
    rest of the way. So the eye is taken from light to dark while the plate is
    still solid, and the plate itself leaves against a page it already matches.
  */
  const lightOut = { duration: reduce ? 0.3 : exit * 0.5, ease: EASE };

  return (
    <motion.div
      key="ceo-logo-intro"
      role="presentation"
      className="fixed inset-0 z-[70] overflow-hidden"
      initial={{ opacity: 1 }}
      /*
        Scale and opacity only.

        This used to animate `filter: blur(14px)` across the whole viewport for
        the length of the exit. A full screen blur is re-rasterised every frame
        it changes, on the one handover this page cannot afford to drop frames
        on, and it was a large part of why the exit read as choppy. The lift
        does the same job and composites.
      */
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
      transition={{
        duration: reduce ? 0.3 : exit,
        ease: EASE,
        opacity: {
          duration: reduce ? 0.3 : exit * 0.5,
          delay: reduce ? 0 : exit * 0.5,
          ease: "linear",
        },
      }}
      style={{ backgroundColor: F.shell }}
    >
      {/* The page under everything, crossfading the last few values to the void. */}
      <motion.div
        aria-hidden
        className="absolute inset-0"
        style={{ backgroundColor: F.shell }}
        exit={reduce ? {} : { backgroundColor: "#030712" }}
        transition={{ duration: reduce ? 0.3 : exit * 0.6, ease: EASE }}
      />

      {/*
        The pool, painted in CSS, for every frame in which the canvas is not.

        Before the reveal is ready the canvas is at zero opacity and paints
        nothing, and after it is released it is gone, so without this the mark
        would be sitting on the shell in both of those windows: ink on navy,
        which is to say invisible. Same colour and same radii as the canvas and
        the mask, so the three are one continuous field and the crossfade in
        and the uncovering at the end have nothing to show.
      */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${LOGO_REVEAL.background} ${F.poolHoldPx}px, ${F.poolFade} ${F.poolEdgePx}px)`,
        }}
        exit={reduce ? {} : { opacity: 0 }}
        transition={lightOut}
      />

      {/*
        The still mark, under the canvas rather than over it.

        Full opacity from the first frame and never animated. While the reveal
        is alive the opaque canvas hides it; the moment the canvas is dropped it
        is what is already on screen. Sized to exactly what the reveal ends on,
        or the handover pops.
      */}
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <Image
          src={LOGO_REVEAL.stillSrc}
          alt={glass ? "" : intro.logoAlt}
          aria-hidden={glass ? true : undefined}
          width={intro.logoWidth}
          height={intro.logoHeight}
          priority
          sizes="(max-width: 640px) 64vw, 26rem"
          className="h-auto select-none"
          style={{ width: glass ? `min(82vw, ${MARK_PX}px)` : "clamp(12rem, 42vw, 22rem)" }}
        />
      </div>

      {/* The reveal. Opaque, full screen, and masked back to a pool below. */}
      {glass && !released && (
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: ready ? 1 : 0 }}
          /*
            Short. This is a crossfade between two drawings of the same mark in
            the same place, so it only has to cover the swap; at 450ms the still
            mark was visibly dissolving under the droplet.
          */
          transition={{ duration: 0.22, ease: "linear" }}
          exit={{ opacity: 0 }}
        >
          <GlassIconReveal
            logo={LOGO_REVEAL.logoSrc}
            label={intro.logoAlt}
            look={LOGO_REVEAL.look}
            className="h-full w-full"
            background={LOGO_REVEAL.background}
            logoColor={LOGO_REVEAL.logoColor}
            iconPlate={false}
            keepPlate={false}
            tileSize={LOGO_REVEAL.tileSize}
            logoScale={LOGO_REVEAL.logoScale}
            finalScale={LOGO_REVEAL.finalScale}
            texSize={LOGO_REVEAL.texSize}
            spectralSamples={LOGO_REVEAL.spectralSamples}
            dprMax={LOGO_REVEAL.dprMax}
            tuning={{
              present: LOGO_REVEAL.present,
              glide: LOGO_REVEAL.glide,
              startZoom: LOGO_REVEAL.startZoom,
              halo: LOGO_REVEAL.halo,
              shadow: LOGO_REVEAL.shadow,
              bevelWidth: LOGO_REVEAL.bevelWidth,
              specular: LOGO_REVEAL.specular,
              ripple: LOGO_REVEAL.ripple,
              edgeMelt: LOGO_REVEAL.edgeMelt,
            }}
            onReady={handleReady}
            replayOnClick
          />
        </motion.div>
      )}

      {/*
        The pool. This is the piece that makes a light backdrop and a dark page
        the same screen: clear over the tile, solid `shell` by the edges, laid
        over the canvas and the still mark alike so neither has an edge of its
        own. It leaves with the light, before the plate moves.
      */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${F.shellFade} ${F.poolHoldPx}px, ${F.shell} ${F.poolEdgePx}px)`,
        }}
        exit={reduce ? {} : { opacity: 0 }}
        transition={lightOut}
      />

      {/*
        Brand light, over the pool rather than under the canvas.

        These used to sit behind the reveal, where the opaque canvas covered
        them for the whole of its life: they were only ever visible in the gap
        before it faded in. Over the top, screened, they tint the pool's rim and
        give the shell around it something other than flat navy.
      */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: [
            `radial-gradient(60% 55% at 18% 22%, ${F.bloomA}, rgba(0,0,0,0) 70%)`,
            `radial-gradient(55% 50% at 84% 78%, ${F.bloomB}, rgba(0,0,0,0) 72%)`,
            `radial-gradient(42% 40% at 72% 16%, ${F.bloomC}, rgba(0,0,0,0) 70%)`,
            `radial-gradient(circle at 50% 50%, ${F.rim} 0px, rgba(0,0,0,0) ${F.poolEdgePx}px)`,
          ].join(","),
          mixBlendMode: "screen",
          opacity: 0.85,
        }}
        exit={reduce ? {} : { opacity: 0 }}
        transition={lightOut}
      />

      {/*
        Grain, over everything including the canvas. This is what sells the
        frost, and it is also why no canvas edge can be found: the same texture
        lies across the glass and the field at the same strength.
      */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `url(${F.grainSrc})`,
          backgroundSize: `${F.grainTilePx}px ${F.grainTilePx}px`,
          backgroundRepeat: "repeat",
          opacity: F.grainOpacity,
          mixBlendMode: "overlay",
        }}
      />
    </motion.div>
  );
}
