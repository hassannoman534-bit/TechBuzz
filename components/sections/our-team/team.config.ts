import type { TeamMemberData } from "../team-showcase/team-library";

/**
 * One node of the org tree.
 *
 * Deliberately thin: the member's name, role, nickname, photo and monogram all
 * stay in team-showcase.config.ts / team-library.ts, which remain the single
 * source of truth. This type only adds the reporting line the tree needs, so
 * there is never a second copy of anybody's details to keep in sync.
 */
export type TeamMember = {
  /** The repo's member slug, used as the node id and the React key. */
  id: string;
  /** Parent node id; null for the root (CEO). */
  parent: string | null;
  /** The repo's own record for this member. */
  data: TeamMemberData;
};

/** Fallback parent for any member missing from TEAM_PARENTS. */
export const FALLBACK_PARENT_ID = "danial-sajid";

/**
 * Reporting lines, keyed by the repo's member slugs. Hierarchy is the only
 * thing that lives here; change a value and the tree re-grows.
 *
 * Order within a sibling group comes from the order of the repo's members
 * array, not from this map, because that is what reads left-to-right in a row.
 */
export const TEAM_PARENTS: Record<string, string | null> = {
  // Tier 0
  "usman-shabbir": null,

  // Tier 1 — straight to the CEO
  "muhammad-mehran": "usman-shabbir",
  "danial-sajid": "usman-shabbir",

  // Tier 2 — technology, under the CTO
  "hassan-noman": "muhammad-mehran",
  "ahmed-zubair": "muhammad-mehran",
  "usman-imtiaz": "muhammad-mehran",

  // Tier 2 — delivery, under the Managing Director
  "saad-u-ghani": FALLBACK_PARENT_ID,
  ghazanfar: FALLBACK_PARENT_ID,
  "shiza-ahmed": FALLBACK_PARENT_ID,
  "bilal-haider": FALLBACK_PARENT_ID,
  "awais-shahid": FALLBACK_PARENT_ID,
  "yousaf-adeel": FALLBACK_PARENT_ID,
  "asad-ahmed": FALLBACK_PARENT_ID,
  mohsin: FALLBACK_PARENT_ID,

  // Tier 3 — content, under Awais
  "hadi-abbas": "awais-shahid",
  "bazal-waheed": "awais-shahid",
};

/**
 * Joins the repo's member array with TEAM_PARENTS into tree nodes, preserving
 * the array's order so siblings keep their configured left-to-right sequence.
 *
 * A member with no entry in the map still appears, reporting to the Managing
 * Director, so adding someone to the roster can never drop them off the chart
 * or trip the layout's "no root" error.
 */
export function buildTeamTree(members: readonly TeamMemberData[]): TeamMember[] {
  return members.map((data) => {
    const mapped = Object.prototype.hasOwnProperty.call(TEAM_PARENTS, data.slug);
    if (!mapped) {
      console.warn(
        `[our-team] "${data.slug}" has no TEAM_PARENTS entry; placing them under "${FALLBACK_PARENT_ID}". Add them to team.config.ts.`,
      );
    }
    return {
      id: data.slug,
      parent: mapped ? TEAM_PARENTS[data.slug] : FALLBACK_PARENT_ID,
      data,
    };
  });
}

/** Card size per depth → cards shrink down the tree, giving the A shape. */
export const TREE_SIZES: ReadonlyArray<readonly [w: number, h: number]> = [
  [172, 215],
  [138, 172],
  [100, 125],
  [88, 110],
];

/** Horizontal gap between siblings, per depth. */
export const TREE_GAP_X: readonly number[] = [0, 70, 20, 15];

/**
 * Vertical gap between tiers at full scale. Every connector curve lives inside
 * this band, which is why one row per tier is what keeps them off the cards.
 */
export const TREE_GAP_Y = 110;

/** Below this container width the tree falls back to the indented rail layout. */
export const TREE_MOBILE_BREAKPOINT = 780;

export const TREE_EASE = [0.22, 1, 0.36, 1] as const;
