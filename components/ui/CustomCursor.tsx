"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

/* ─── CustomCursor ───────────────────────────────────────────────────────────
   Renders a precise dot + lagging ring cursor. Responds to:
     data-cursor="magnetic"  → ring scales 2.5× with cyan border
     data-cursor="text"      → dot vanishes, ring becomes a blur lens 4×
     data-cursor="hidden"    → dot and ring both vanish, for a section with its own cursor
     data-cursor="explore"   → dot grows 8× with mix-blend-mode:difference
                               (inverts colors behind it — Cuberto/Exoape style)
──────────────────────────────────────────────────────────────────────────── */

type CursorMode = "default" | "magnetic" | "text" | "explore" | "hidden";

export default function CustomCursor() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <CursorInner />;
}

function CursorInner() {
  const dotX = useMotionValue(-100);
  const dotY = useMotionValue(-100);

  const springConfig = { stiffness: 150, damping: 20, mass: 0.5 };
  const ringX = useSpring(dotX, springConfig);
  const ringY = useSpring(dotY, springConfig);

  const [mode, setMode] = useState<CursorMode>("default");

  useEffect(() => {
    document.body.style.cursor = "none";

    /** Last pointer position, so the mode can be re-read when the page moves under a still pointer. */
    let px = -1;
    let py = -1;

    const modeFrom = (el: Element | null) => {
      const host = (el as HTMLElement | null)?.closest("[data-cursor]") as HTMLElement | null;
      setMode((host?.dataset.cursor as CursorMode | undefined) ?? "default");
    };

    function onMouseMove(e: MouseEvent) {
      px = e.clientX;
      py = e.clientY;
      dotX.set(px);
      dotY.set(py);
      // Read the mode here as well as on mouseover. mouseover only fires when the pointer crosses
      // into a different element, so a mode set by one section survived until the pointer happened
      // to cross a boundary, which is how "hidden" leaked out of the market list and left no cursor
      // at all on the rest of the page.
      modeFrom(e.target as Element | null);
    }

    function onMouseOver(e: MouseEvent) {
      modeFrom(e.target as Element | null);
    }

    /**
     * Scrolling moves the document under a pointer that has not moved, so no pointer event fires and
     * the mode goes stale. Clicking a market scrolls the page to the ledger: the list was left behind
     * but its "hidden" mode stayed, and the cursor was invisible until the pointer crossed something.
     */
    function onScroll() {
      if (px < 0) return;
      modeFrom(document.elementFromPoint(px, py));
    }

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mouseover", onMouseOver, { passive: true });
    const onBlur = () => setMode("default");
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("blur", onBlur);

    return () => {
      document.body.style.cursor = "auto";
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseover", onMouseOver);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("blur", onBlur);
    };
  }, [dotX, dotY]);

  const isExplore = mode === "explore";

  /* DOT: in explore mode, scale×8 with mix-blend-mode:difference */
  const dotScale = mode === "text" || mode === "hidden" ? 0 : isExplore ? 8 : 1;
  /**
   * The spring has to be driven by a motion value. Handed a plain number, useSpring takes it as the
   * starting value and never looks at it again, so the dot sat at scale 1 whatever the mode said:
   * "hidden" left a white dot on top of sections that supply their own cursor, and "explore" and
   * "text" never did anything at all.
   */
  const dotTarget = useMotionValue(dotScale);
  const dotSpring = useSpring(dotTarget, { stiffness: 200, damping: 28 });
  useEffect(() => {
    dotTarget.set(dotScale);
  }, [dotScale, dotTarget]);

  /* RING: hidden in explore mode */
  const ringScale       = mode === "magnetic" ? 2.5 : mode === "text" ? 4 : 1;
  const ringOpacity     = isExplore || mode === "hidden" ? 0 : 1;
  const ringBorderColor = mode === "magnetic" ? "rgba(56,189,248,0.6)" : "rgba(255,255,255,0.4)";
  const ringBg          = mode === "text" ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0)";
  const ringBlur        = mode === "text" ? "blur(4px)" : "blur(0px)";

  const baseStyle: React.CSSProperties = {
    position:      "fixed",
    pointerEvents: "none",
    zIndex:        9999,
    top:           0,
    left:          0,
  };

  return (
    <>
      {/* DOT — mix-blend-mode:difference always set for seamless transition */}
      <motion.div
        style={{
          ...baseStyle,
          width:           "8px",
          height:          "8px",
          borderRadius:    "50%",
          backgroundColor: "#ffffff",
          mixBlendMode:    "difference",
          x:               dotX,
          y:               dotY,
          translateX:      "-50%",
          translateY:      "-50%",
          scale:           dotSpring,
        }}
      />

      {/* RING — spring-lagged follower, hidden during explore */}
      <motion.div
        style={{
          ...baseStyle,
          width:        "36px",
          height:       "36px",
          borderRadius: "50%",
          x:            ringX,
          y:            ringY,
          translateX:   "-50%",
          translateY:   "-50%",
        }}
        animate={{
          scale:           ringScale,
          opacity:         ringOpacity,
          borderColor:     ringBorderColor,
          backgroundColor: ringBg,
          backdropFilter:  ringBlur,
          borderWidth:     "1px",
          borderStyle:     "solid",
        }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      />
    </>
  );
}
