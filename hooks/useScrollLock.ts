"use client";

import { useEffect } from "react";
import { useLenis } from "lenis/react";

/**
 * A single reference count, shared by every caller, not one boolean per
 * component.
 *
 * Five unrelated overlays want page scroll frozen while they're open — the
 * checkout drawer, the service dialog, the folio lightbox, the team stage,
 * and the CEO page's logo intro. Each used to toggle `lenis.stop()`/`start()`
 * and `document.*.style.overflow` on its own, guarded only by its own local
 * `open` boolean. That's fine in isolation, but if a second one can ever be
 * open while the first still is, the one that closes first calls `start()`
 * and restores `overflow` on its way out — even though the first is still
 * open and still expects scroll to be stopped. A shared count means the lock
 * only actually lifts once every holder has let go.
 *
 * Locking `<body>`, never `<html>`: `<html>` is `h-full` on this site, and
 * `overflow: hidden` there turns it into its own scroll container, which
 * breaks every `position: sticky` section on the page (this is the bug
 * team-stage.tsx already found the hard way — see its own history).
 */
let lockCount = 0;
let previousBodyOverflow: string | null = null;

/** True while any overlay on the page currently holds the lock. */
export function isScrollLocked(): boolean {
  return lockCount > 0;
}

/**
 * Freezes page scroll (Lenis + `document.body`) for as long as `locked` is
 * true, and un-freezes it once every component asking for a lock has
 * released theirs — never just because the most recent one did.
 *
 * Callers still own their own Escape/arrow-key handling, focus management,
 * etc. — this hook only owns the scroll freeze itself.
 */
export function useScrollLock(locked: boolean): void {
  const lenis = useLenis();

  useEffect(() => {
    if (!locked) return;

    const wasUnlocked = lockCount === 0;
    lockCount += 1;
    if (wasUnlocked) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      lenis?.stop();
    }

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        document.body.style.overflow = previousBodyOverflow ?? "";
        previousBodyOverflow = null;
        lenis?.start();
      }
    };
  }, [locked, lenis]);
}
