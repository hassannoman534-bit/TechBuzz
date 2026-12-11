/**
 * The work ribbon on the portfolio page.
 *
 * A strip of client screenshots bent around a helix, rising through a pinned
 * stage and spinning past as the page scrolls. Ported from a 21st.dev component
 * (kedhareswer/helix-ribbon-hero), reduced to the ribbon alone: the original is
 * a whole hero with a letter by letter headline, a portrait, a nav, a bio and a
 * closing grid, none of which this page wants or has room for.
 *
 * ── What the geometry means ─────────────────────────────────────────────────
 *
 * Each card is cut into `slices` vertical strips, and each strip is rendered
 * twice, front and back. The strips are placed around a cylinder of radius R at
 * increasing angle, each one descending by a fraction of `pitch`, and skewed by
 * the angle between its own width and that descent so neighbours meet flush.
 * That is what turns a row of flat divs into one continuous bent surface.
 *
 * R is not a free number: it falls out of `cardWidth` and `perTurn`, because a
 * turn has to be exactly `perTurn` cards around. Change either and the radius
 * follows.
 */

export type RibbonWork = {
  /** 3:2 image in /public. Anything else is stretched: the slice background is
   *  sized explicitly, so a 16:9 source would be squashed into a 3:2 card. */
  src: string;
  /** Which site this is (not shown: the ribbon is decorative). */
  title: string;
  /** Alt text, kept for when the work is shown as content elsewhere. */
  alt: string;
};

export const RIBBON = {
  /** Master switch. False drops the section without touching the page. */
  enabled: true,

  /**
   * Screen heights of scroll the ribbon takes, on top of the pinned stage.
   * The section ends up (screens + 1) stage heights tall.
   *
   * 1.25, down from 3, since the landing grid went: the ribbon used to pass
   * in 0.58 of a 4 screen pin (2.32 screens of scroll) and then hand the
   * stage to the grid. It now spans 1.07 of a 2.25 screen pin (2.41 screens),
   * so it turns at about the same rate as before.
   */
  screens: 1.25,

  /**
   * Cards per full turn of the helix.
   *
   * The upstream default is 7, tuned for the twelve cards it ships with. With
   * eight the ribbon would be barely over one turn and read as a flat strip
   * that happens to be bent, so this is tightened to six: the same eight cards
   * now make a third of a turn more, and the curvature is visible rather than
   * implied.
   */
  perTurn: 6,
  /** Vertical strips per card, per face. Each one is a composited layer, so
   *  this is the layer count knob: 8 cards at 4 slices is 64 divs. */
  slices: 4,
  /** A turn's descent, in card heights. */
  pitch: 1.34,
  /** The whole ribbon's lean, degrees. */
  tiltZ: -17,
  tiltX: -9,

  /**
   * When the ribbon enters and leaves, as a fraction of the pin. The end runs
   * past 1 on purpose: the ribbon clears the top of the stage at about 0.8 of
   * its own run, so ending at 1.1 has its tail leaving just as the pin lets
   * go and the client wall that follows comes up from below, with no empty
   * screen between them.
   */
  phase: [0.03, 1.1] as [number, number],

  /**
   * How hard the ribbon's travel is smoothed, in ms.
   *
   * Lenis is already smoothing the scroll, so this is deliberately lighter than
   * the upstream 110: at that value the two filters stack and the ribbon lags
   * noticeably behind the page.
   */
  easeMs: 60,

  /** Darkest a strip gets as it turns away from the viewer. */
  shadeFloor: 0.66,

  /**
   * The work. Eight of the old portfolio's website mockups, the only images in
   * `assets/folio/15_webfolio` that are screenshots rather than the pill
   * buttons the old WordPress page used for navigation.
   *
   * Flattened onto a card colour rather than left transparent: the sources are
   * cut-out device mockups on alpha, and on alpha the ribbon has no surface,
   * so the strips, the seams and the shading that give it its form all vanish
   * and it reads as unrelated laptops tumbling through the dark.
   *
   * The ribbon is decorative (aria-hidden), so `title` and `alt` are not shown
   * anywhere since the landing grid went. Kept so the data stays complete.
   * TODO Malik: these are named by position because the filenames in the old
   * export do not say whose site each one is.
   */
  work: [
    { src: "/assets/portfolio/ribbon/work-01.webp", title: "Client site 01", alt: "Client website design, one" },
    { src: "/assets/portfolio/ribbon/work-02.webp", title: "Client site 02", alt: "Client website design, two" },
    { src: "/assets/portfolio/ribbon/work-03.webp", title: "Client site 03", alt: "Client website design, three" },
    { src: "/assets/portfolio/ribbon/work-04.webp", title: "Client site 04", alt: "Client website design, four" },
    { src: "/assets/portfolio/ribbon/work-05.webp", title: "Client site 05", alt: "Client website design, five" },
    { src: "/assets/portfolio/ribbon/work-06.webp", title: "Client site 06", alt: "Client website design, six" },
    { src: "/assets/portfolio/ribbon/work-07.webp", title: "Client site 07", alt: "Client website design, seven" },
    { src: "/assets/portfolio/ribbon/work-08.webp", title: "Client site 08", alt: "Client website design, eight" },
  ] satisfies RibbonWork[],
} as const;
