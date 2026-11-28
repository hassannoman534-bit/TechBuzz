"use client";

import { useEffect } from "react";
import { useLenis } from "lenis/react";
import { isScrollLocked } from "./useScrollLock";

/**
 * Keeps Framer Motion's useScroll accurate when Lenis drives scrolling.
 * Lenis intercepts wheel/touch events and animates scroll itself, so the
 * native window scroll position only updates when Lenis ticks. This hook
 * dispatches a synthetic "scroll" event on every Lenis frame so that
 * Framer Motion's ScrollMotionValues stay in sync.
 */
export function useLenisSync() {
  const lenis = useLenis();

  useEffect(() => {
    if (!lenis) return;

    // Re-entrancy guard: dispatching a native "scroll" event synchronously
    // re-enters Lenis's own onNativeScroll handler, which re-emits "scroll" —
    // without this flag that feedback loop recurses until the call stack
    // overflows ("Maximum call stack size exceeded") during fast scrolling.
    // Framer still receives exactly one synthetic scroll event per Lenis frame.
    let dispatching = false;
    function onScroll() {
      if (dispatching) return;
      dispatching = true;
      try {
        window.dispatchEvent(new Event("scroll", { bubbles: false }));
      } finally {
        dispatching = false;
      }
    }

    lenis.on("scroll", onScroll);
    return () => {
      lenis.off("scroll", onScroll);
    };
  }, [lenis]);

  /*
    Lenis is mounted once in the root layout and lives for the whole visit —
    it is never remounted by client-side navigation, only by a real reload.
    Its scroll/resize/raf loop is driven by requestAnimationFrame, which the
    browser can freeze mid-tick: a backgrounded tab, the phone locking, or the
    page being frozen for the back/forward cache (bfcache) instead of torn
    down. None of that is a React unmount, so no component's own cleanup runs
    to restart it — and nothing elsewhere in the app was listening for the tab
    coming back, so a loop frozen at the wrong moment could stay frozen until
    a hard reload created a fresh Lenis instance from scratch. This restarts
    it whenever the page becomes visible again, unless some overlay (a
    dialog, the folio lightbox, the CEO logo intro, etc.) genuinely has scroll
    locked right now — see useScrollLock, which is what actually owns that.
  */
  useEffect(() => {
    if (!lenis) return;

    const recover = (): void => {
      if (isScrollLocked()) return;
      lenis.start();
      lenis.resize();
    };

    const onVisibility = (): void => {
      if (document.visibilityState === "visible") recover();
    };
    const onPageShow = (e: PageTransitionEvent): void => {
      if (e.persisted) recover();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [lenis]);
}
