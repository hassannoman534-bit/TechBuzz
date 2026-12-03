"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { TREE_EASE, TREE_MOBILE_BREAKPOINT, type TeamMember } from "./team.config";
import { fitLayout, type LaidOutNode } from "./tree-layout";
import { TreeEdges } from "./tree-edges";

export type TeamTreeProps = {
  /** Tree nodes, in sibling order. Build with buildTeamTree() from the repo's roster. */
  members: TeamMember[];
  /**
   * Render one node. Plug the existing tile adapter in here — the tree never
   * touches the tile's internals, its hover state or its click behaviour.
   */
  renderCard: (args: {
    member: TeamMember;
    index: number;
    size: "l" | "m" | "s";
    node: LaidOutNode;
  }) => ReactNode;
  /** fires the first time a node scrolls into view — drives the header ticks */
  onReveal?: (memberId: string, index: number) => void;
  className?: string;
};

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Container width to lay out against before the ResizeObserver has reported. */
const ASSUMED_WIDTH = 1200;

export function TeamTree({ members, renderCard, onReveal, className }: TeamTreeProps) {
  const reducedMotion = useReducedMotionSafe();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(0);
  const [lit, setLit] = useState<ReadonlySet<string>>(() => new Set());

  // measured once per resize, never on scroll
  useIsoLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setAvailable(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(
    () => fitLayout(members, available || ASSUMED_WIDTH, TREE_MOBILE_BREAKPOINT),
    [members, available],
  );
  const indexOf = useMemo(() => new Map(members.map((m, i) => [m.id, i])), [members]);

  const markLit = useCallback(
    (id: string) => {
      setLit((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      onReveal?.(id, indexOf.get(id) ?? 0);
    },
    [indexOf, onReveal],
  );

  return (
    <div ref={wrapRef} className={cn("relative w-full", className)}>
      {/*
        NO CSS transform on this element. The layout is already fitted in
        tree-layout's number space. A `scale()` here reintroduces the bug where
        shared-layout portraits slide in from the right when the spotlight closes,
        because Framer Motion measures bounding boxes it cannot correct for.
      */}
      <div
        className="relative mx-auto"
        style={{
          width: layout.width,
          height: layout.height,
          visibility: available === 0 ? "hidden" : "visible",
        }}
      >
        <TreeEdges
          edges={layout.edges}
          width={layout.width}
          height={layout.height}
          lit={lit}
          reducedMotion={reducedMotion}
        />

        {layout.nodes.map((node) => {
          const index = indexOf.get(node.member.id) ?? 0;
          const size: "l" | "m" | "s" = node.w >= 150 ? "l" : node.w >= 110 ? "m" : "s";
          // 55ms per sibling, capped — long staggers read as lag
          const delay = reducedMotion ? 0 : Math.min(node.siblingIndex, 6) * 0.055;
          return (
            <motion.div
              key={node.member.id}
              className="absolute z-[1]"
              style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
              initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.3, margin: "0px 0px -5% 0px" }}
              transition={{ duration: 0.62, ease: TREE_EASE, delay }}
              onViewportEnter={() => markLit(node.member.id)}
            >
              {renderCard({ member: node.member, index, size, node })}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
