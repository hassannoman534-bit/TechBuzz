"use client";

import Image from "next/image";
import { useEffect, type RefObject } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { useFinePointer } from "@/lib/use-fine-pointer";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { IMAGE_BY_ART } from "./service-art";
import type { ServiceArt as ArtKind } from "./services.config";

const SPRING = { stiffness: 220, damping: 26, mass: 0.7 };

type CursorPreviewProps = {
  /** Which service's real work to show, or null to hide the panel. */
  art: ArtKind | null;
  /** The list the panel tracks the cursor within; position is relative to it. */
  containerRef: RefObject<HTMLUListElement | null>;
};

/**
 * A small panel that follows the cursor over the services list, showing the
 * real client work behind whichever row the mouse is actually over — the
 * "horizontal layout, animated" preview pattern Awwwards tags on agency
 * services elements (Sirkhet, Grape Agency), scaled down to a hover preview
 * rather than a full standalone layout.
 *
 * Desktop/fine-pointer only. On touch there's no cursor to follow, and the
 * accordion's own tap-to-open already shows the row's content directly, so
 * this renders nothing there rather than finding somewhere else to put it.
 *
 * A separate pointermove listener from the accordion's own hover-intent one
 * (services-accordion.tsx): that one decides *which* row is active, after a
 * short intent delay; this one only ever positions the panel, every frame,
 * with no delay of its own — the two can stay independent because neither
 * reads the other's state.
 */
export function CursorPreview({ art, containerRef }: CursorPreviewProps) {
  const fine = useFinePointer();
  const reduce = useReducedMotionSafe();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);

  useEffect(() => {
    if (!fine || reduce) return;
    const el = containerRef.current;
    if (!el) return;
    const onMove = (e: PointerEvent): void => {
      const r = el.getBoundingClientRect();
      x.set(e.clientX - r.left);
      y.set(e.clientY - r.top);
    };
    el.addEventListener("pointermove", onMove);
    return () => el.removeEventListener("pointermove", onMove);
  }, [fine, reduce, containerRef, x, y]);

  if (!fine || reduce) return null;

  const active = art !== null;
  const { src, alt } = art ? IMAGE_BY_ART[art] : { src: "", alt: "" };

  return (
    <motion.div
      aria-hidden
      style={{ left: sx, top: sy }}
      initial={false}
      animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.85 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none absolute z-20 h-[9.5rem] w-[13rem] -translate-x-1/2 -translate-y-[130%] overflow-hidden rounded-[18px] bg-[#080b18] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.85),inset_0_1px_0_rgb(255_255_255/0.12),inset_0_0_0_1px_rgb(255_255_255/0.1)]"
    >
      {active && (
        <>
          <Image src={src} alt={alt} fill sizes="208px" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
        </>
      )}
    </motion.div>
  );
}
