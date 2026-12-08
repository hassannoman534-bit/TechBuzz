"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { PAPER } from "./belief-letter.config";
import "./paper-view.css";

type PaperViewProps = {
  /** The painted letter. Null while fonts are still resolving: the slot shows bare stock. */
  paper: HTMLCanvasElement | null;
  className?: string;
};

/**
 * Shows the painted letter canvas itself, not a copy of it.
 *
 * The same element is the WebGL sheet's texture source, so the stand-in and
 * the live sheet are one set of pixels and cannot differ in size or wrap. A
 * canvas can sit in the document and feed a texture at the same time; the
 * upload reads its pixels, it does not take the element. When this unmounts
 * the canvas is detached, never cleared, so the texture is unaffected.
 *
 * Height leads, width follows the canvas's own A4 ratio, exactly as the mesh is
 * sized from the slot's height.
 */
export function PaperView({ paper, className }: PaperViewProps): React.ReactElement {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !paper) return;
    host.replaceChildren(paper);
    return () => {
      if (paper.parentElement === host) host.removeChild(paper);
    };
  }, [paper]);

  return (
    <div ref={hostRef} aria-hidden className={cn("paper-view h-full w-full", className)}>
      {!paper && (
        <div
          className="mx-auto h-full rounded-[2px]"
          style={{ aspectRatio: "1 / 1.414", background: `linear-gradient(150deg, ${PAPER.stockLight}, ${PAPER.stockMid} 52%, ${PAPER.stockShade})` }}
        />
      )}
    </div>
  );
}
