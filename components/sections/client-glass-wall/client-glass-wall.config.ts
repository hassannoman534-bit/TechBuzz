import { clientWall, type ClientLogo } from "@/components/sections/client-wall/client-wall.config";

/**
 * The glass client wall on /portfolio, right after the work ribbon.
 *
 * Native rebuild of the 21st.dev Assistant Wall (Louis Studios): a staggered
 * wall of glass cards that hands the centre to the next card every few
 * seconds, each card leaving a beat after the one above it. The hand-off
 * curves are the source's own measured tables (glass-wall-motion.ts), so the
 * motion is the same; how it is drawn is not. See client-glass-wall.tsx.
 *
 * The cards carry client logos, not assistant messages, and the data is the
 * existing logo wall's (client-wall.config.ts): one list of clients for the
 * site, so a logo added or removed there changes both walls.
 */

export type ClientGlassWallContent = {
  /** Heading, one string per line. The last line is set in the accent serif. */
  lines: string[];
  sub: string;
  clients: ClientLogo[];
};

export const clientGlassWall: ClientGlassWallContent = {
  lines: ["Brands that", "trust us"],
  sub: clientWall.sub,
  clients: clientWall.clients,
};

export const GLASS_WALL = {
  /** Master switch. False drops the section without touching the page. */
  enabled: true,
  /**
   * Seconds between hand-offs. The source shipped 10 for a sentence per card;
   * a logo reads faster. A hand-off's glide settles in about 6.5s, so below
   * that the next one begins while the last is still easing in, and the wall
   * never quite stops: it drifts, which is the intended feel.
   */
  interval: 5,
  /** Playback speed of each hand-off. 1 is the source's measured timing. */
  speed: 1,
  /** Seconds after the wall has risen in before the first hand-off. */
  firstHandOff: 1.6,
  /**
   * Vertical motion blur during a hand-off: a pre-blurred copy of each card's
   * logo and name crossfades in with speed. The blur itself is painted once;
   * only opacity changes per frame. False keeps the cards sharp throughout.
   */
  motionBlur: true,
  /** Where the focus card sits, as a share of the section. Desktop puts the wall right of the heading. */
  focus: { wide: { x: 0.66, y: 0.5 }, narrow: { x: 0.5, y: 0.66 } },
  /** Desktop: share of the section width the heading's solid scrim covers. Cards wholly under it are not drawn. */
  hiddenLeft: 0.26,
  /** Widest a card may be, as a share of the section width. */
  cardShare: { wide: 0.27, narrow: 0.58 },
  /** Width at and above which the desktop layout applies, px. Tailwind's lg. */
  wideAbovePx: 1024,
} as const;
