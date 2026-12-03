"use client";

import { memo } from "react";
import { motion } from "framer-motion";
import { TREE_EASE } from "./team.config";
import type { LaidOutEdge } from "./tree-layout";

/** Hue by child depth: trunk reads violet, mid ion, leaves aurora. */
const HUE = ["#7b61ff", "#4f9bff", "#22d8ff", "#2cf5b0"] as const;
const hueAt = (d: number) => HUE[Math.min(d, HUE.length - 1)];

type TreeEdgesProps = {
  edges: LaidOutEdge[];
  width: number;
  height: number;
  /** ids of children whose incoming edge is lit */
  lit: ReadonlySet<string>;
  reducedMotion: boolean;
};

function Edge({
  edge,
  isLit,
  reducedMotion,
}: {
  edge: LaidOutEdge;
  isLit: boolean;
  reducedMotion: boolean;
}) {
  const hue = hueAt(edge.depth);
  const draw = reducedMotion ? { duration: 0 } : { duration: 0.9, ease: TREE_EASE };

  return (
    <g>
      {/* structure reads before it lights */}
      <path d={edge.d} className="fill-none stroke-white/[0.045]" strokeWidth={1} />

      <motion.path
        d={edge.d}
        className="fill-none"
        stroke={hue}
        strokeWidth={5}
        strokeLinecap="round"
        filter="url(#team-tree-soft)"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={isLit ? { pathLength: 1, opacity: 0.5 } : { pathLength: 0, opacity: 0 }}
        transition={draw}
      />

      <motion.path
        d={edge.d}
        className="fill-none"
        stroke={hue}
        strokeWidth={1.25}
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={isLit ? { pathLength: 1, opacity: 0.8 } : { pathLength: 0, opacity: 0 }}
        transition={draw}
      />
    </g>
  );
}

export const TreeEdges = memo(function TreeEdges({
  edges,
  width,
  height,
  lit,
  reducedMotion,
}: TreeEdgesProps) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
    >
      <defs>
        {/* small stdDeviation: a wide blur over this surface is expensive and the
            project bans heavy blur on large layers */}
        <filter id="team-tree-soft" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
      </defs>
      {edges.map((e) => (
        <Edge key={e.id} edge={e} isLit={lit.has(e.childId)} reducedMotion={reducedMotion} />
      ))}
    </svg>
  );
});
