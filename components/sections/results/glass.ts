/**
 * The navbar pill's glass (`.nimbus-glass` in liquid-glass-navbar.tsx, dark tone), as Tailwind
 * classes, so chips and buttons on /results read as the same material without a second WebGL
 * surface. Keep in step with NIMBUS_CSS if that recipe changes.
 */
export const NAV_GLASS =
  "bg-[rgba(10,12,30,0.28)] backdrop-blur-[10px] backdrop-saturate-[1.2] backdrop-brightness-[1.08] shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),inset_0_0_0_1px_rgba(255,255,255,0.2),0_12px_32px_-14px_rgba(0,40,90,0.5),0_2px_6px_rgba(0,40,90,0.1)]";

/** The navbar's active water drop, for a selected chip. */
export const NAV_DROP =
  "bg-[radial-gradient(120%_140%_at_30%_0%,rgba(255,255,255,0.28),rgba(255,255,255,0)_55%),rgba(255,255,255,0.12)] shadow-[inset_0_1px_1px_rgba(255,255,255,0.6),inset_0_-2px_6px_rgba(0,162,255,0.22),inset_0_0_0_1px_rgba(255,255,255,0.35)]";
