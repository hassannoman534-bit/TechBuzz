/**
 * The belief letter: a sheet of paper the reader can pick up and turn.
 *
 * Why this exists. The page already states that the company was built on one
 * idea and names it, then streams the long message through the camera. What was
 * missing was the artefact: the thing the message was transcribed from. This is
 * that sheet, and it sits between the stage and the sign off, so the order of
 * the page reads idea, then argument, then object, then signature.
 *
 * Copy rules, same as the rest of this folder: short sentences, no dashes.
 * Paragraphs wrap in the browser, so these can be edited, though the sheet is
 * A4 and the copy has to fit above the signature at the type size below. An empty string is
 * a paragraph break.
 *
 * Fonts are the ones already loaded site wide, so the sheet costs no extra
 * font request: Syne for the letterhead and the vertical word, Newsreader for
 * the body, Caveat for the signature. Georgia and friends were the obvious
 * choice for a letter, but a system serif renders differently on every machine,
 * so visitors would not be looking at the same letter. These are loaded, so
 * everyone is.
 */

export type BeliefLetterContent = {
  /** Small caps line at the head of the sheet. */
  letterhead: string;
  /** Runs down the right margin in display type. Kept to one short word. */
  verticalWord: string;
  /** Label above the body. */
  label: string;
  /** Body paragraphs. An empty string is a break. */
  body: string[];
  /** Handwritten signature. The formal name and role live in CeoSignoff below. */
  signature: string;
  /** Faint line under the rule. */
  place: string;
  /** Monogram inside the seal. Two characters, three at the most. */
  monogram: string;
  /** Section heading and the cue under the sheet. */
  eyebrow: string;
  heading: string;
  cue: string;
  cueTouch: string;
  /** Shown under the sheet in the reader. */
  cueRead: string;
  /** Accessible names of the controls that open and close the reader. */
  openLabel: string;
  closeLabel: string;
};

export const beliefLetter: BeliefLetterContent = {
  letterhead: "TechBuzz",
  verticalWord: "Belief",
  label: "Our belief",
  body: [
    "That the work should be good enough to argue for itself.",
    "",
    "Restaurants taught us this. A full room is not won by a louder voice. It is won by the photograph that makes someone hungry, and by the hour you chose to post it.",
    "",
    "So we do not win accounts on the strength of a deck. We win them in the second month, when the numbers move and the client stops checking whether we replied.",
  ],
  signature: "Muhammad Usman",
  place: "Lahore",
  monogram: "TB",
  eyebrow: "Signed",
  heading: "The letter itself",
  cue: "Click to read it",
  cueTouch: "Tap to read it",
  cueRead: "Esc or click outside to close",
  openLabel: "Read the letter close up",
  closeLabel: "Close the letter",
};

/**
 * The sheet is laid out in a 1280 by 1810 reference space (A4, 1 to 1.414) and
 * every size on it is a share of the sheet's width, in container query units.
 * Type, margins and the seal therefore scale together with the sheet at any
 * viewport, zoom or display scaling. The old stand-in used rem type inside an
 * svh sized sheet, so on a short window its text outgrew the paper.
 */
export const SHEET = {
  refW: 1280,
  ratio: 1.414,
} as const;

/** Sheet colours. */
export const PAPER = {
  /** Stock, light to shade. Painted as a soft diagonal so the sheet is never flat. */
  stockLight: "#eaeefa",
  stockMid: "#dfe5f5",
  stockShade: "#c7d0e8",
  /** Body ink. Near black, cooled, so it sits on paper rather than on screen. */
  ink: "#121a31",
  inkSoft: "#3c4867",
  inkFaint: "#707b99",
  /** Accent, for rules, the vertical word, the label and the seal. Brand violet. */
  gold: "#5748c9",
  goldSoft: "#7b61ff",
  goldPale: "#aeb8ff",
} as const;

/** Hover tilt for a fine pointer. Transform only. */
export const LETTER_TILT = {
  /** Resting lean, degrees. Paper put down on a desk, not hung on a wall. */
  restZ: -1.2,
  /** Furthest the pointer can turn it, degrees. */
  maxX: 5,
  maxY: 7,
  /** Lift on hover. */
  hoverScale: 1.015,
  spring: { stiffness: 170, damping: 22, mass: 0.6 },
  /** Perspective on the slot, px. Long, so the type never shears. */
  perspective: 1400,
} as const;
