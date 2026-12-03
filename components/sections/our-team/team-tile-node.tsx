"use client";

import { useCallback } from "react";
import { TeamTile } from "../team-showcase/team-tile";
import type { TeamMember } from "./team.config";

type TeamTileNodeProps = {
  /** The tree node, carrying the repo's member record. */
  member: TeamMember;
  /** The member's index in the roster — drives openIndex and the tile's caption. */
  index: number;
  /** This node's slot height in px. The tile derives its width from its own 4:5 ratio. */
  height: number;
  /** Index of the open member, or null while browsing. Straight from the stage. */
  openIndex: number | null;
  onOpen: (index: number) => void;
};

/** The tree has nothing to drag, so a click is never the tail of a drag. */
const NEVER_DRAGGED = (): boolean => false;

/**
 * Adapter: lets the existing rail tile sit in a tree node.
 *
 * TeamTile was written for the horizontal rail and still expects that contract.
 * This supplies it from a tree context without touching the tile itself, so the
 * hover caption, the click, and the layoutId flight to the spotlight are exactly
 * what they were on the rail.
 *
 * Two of the rail's props have no meaning here and are answered rather than
 * removed: `wasDragged` is always false, and `onFocusTile` is a no-op (see
 * below). The third, the portrait's layoutId, is not a prop at all — the tile
 * derives it from `member.slug` via portraitLayoutId(), so the flight keeps
 * working with nothing passed through.
 *
 * Sizing: the tile reads `--tile-h`, which the rail set on its track. Every
 * TREE_SIZES pair is 4:5, so setting it to the node's height reproduces the
 * node's width through the tile's own aspect-ratio.
 */
export function TeamTileNode({ member, index, height, openIndex, onOpen }: TeamTileNodeProps) {
  /*
    The rail used this to scroll a focused tile into the centre of its viewport.
    A tree node is already in normal page flow, so the browser's own focus
    scrolling lands it correctly and anything extra here would fight it — and
    while the spotlight is open the stage scrolls nothing at all.
  */
  const handleFocusTile = useCallback((): void => {}, []);

  return (
    <div className="h-full w-full" style={{ ["--tile-h" as string]: `${height}px` }}>
      <TeamTile
        member={member.data}
        index={index}
        openIndex={openIndex}
        onOpen={onOpen}
        onFocusTile={handleFocusTile}
        wasDragged={NEVER_DRAGGED}
      />
    </div>
  );
}
