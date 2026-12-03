"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useMotionValue } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { useFinePointer } from "@/lib/use-fine-pointer";
import { useScrollLock } from "@/hooks/useScrollLock";
import { TeamTree } from "@/components/sections/our-team/team-tree";
import { TeamTileNode } from "@/components/sections/our-team/team-tile-node";
import { buildTeamTree, type TeamMember as TreeNode } from "@/components/sections/our-team/team.config";
import type { LaidOutNode } from "@/components/sections/our-team/tree-layout";
import type { TeamMemberData } from "./team-library";
import { TeamRuler } from "./team-ruler";
import { SpotlightBackdrop, SpotlightPortrait, type SpotlightPhase } from "./team-spotlight";
import { TeamCard } from "./team-card";
import { EASE, GUTTER, NAME_TINT, ROLE_TINT, TEXT_FONT, TOP_BAR, usePointer } from "./team-motion";
import { useSpotlightSwipe } from "./use-spotlight-swipe";

type TeamStageProps = {
  members: TeamMemberData[];
  eyebrow: string;
  roleCue: string;
};

/**
 * Our Team stage. A vertical org tree in normal page flow, plus the spotlight it opens into.
 *   Browse: scroll the page; each tier fades up and its connectors draw in as it arrives.
 *   Click 1: the tile morphs to the centre of the viewport (layoutId), the first name rises
 *            in giant letters (filled behind the photo, outlined in front, so it always reads).
 *   Click 2: the name leaves, the designation wipes in, a glass card fades in below.
 *   Close (X or Esc): everything reverses back into the tree. Page scroll is paused while open.
 *   Switching: while open, a horizontal drag, a two finger trackpad swipe, the arrow keys or the
 *            small arrows move to the previous or next member without closing.
 *
 * The tree replaced a pinned horizontal rail. Everything the rail owned — the scroll-driven
 * track, its drag handling, its measurement and the page-height padding that drove it — is gone;
 * the spotlight it fed is unchanged, and now lives in a fixed overlay so it stays centred on the
 * viewport wherever down the tree it was opened from.
 */
export function TeamStage({ members, eyebrow, roleCue }: TeamStageProps) {
  const reduce = useReducedMotionSafe();
  const fine = useFinePointer();
  const pointer = usePointer(fine && !reduce);

  /** Hierarchy joined onto the roster. Pure, so it is safe to memoise on members. */
  const nodes = useMemo(() => buildTeamTree(members), [members]);

  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const openIndexRef = useRef<number | null>(null);
  useEffect(() => {
    openIndexRef.current = openIndex;
  }, [openIndex]);
  const lastSwitchRef = useRef(0);
  const dragX = useMotionValue(0);
  const [phase, setPhase] = useState<SpotlightPhase>("name");
  const lastOpenRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLElement>(null);

  /*
    The ruler's marker used to track the rail's scroll progress. There is no rail,
    so it tracks how much of the tree has been revealed instead: one set per card,
    never a value per frame, and a motion value rather than state so the header
    does not re-render as the page scrolls.
  */
  const revealedRef = useRef<Set<string>>(new Set());
  const progress = useMotionValue(0);
  const handleReveal = useCallback(
    (memberId: string): void => {
      if (revealedRef.current.has(memberId)) return;
      revealedRef.current.add(memberId);
      const span = Math.max(1, members.length - 1);
      progress.set(Math.min(1, (revealedRef.current.size - 1) / span));
    },
    [members.length, progress],
  );

  /**
   * Opens a member. The spotlight is fixed to the viewport, so unlike the rail version
   * this never has to scroll the page into a pinned position first — it just opens.
   */
  const open = useCallback((index: number): void => {
    lastOpenRef.current = index;
    setPhase("name");
    setOpenIndex(index);
  }, []);

  /** Moves to the previous or next member while open (no close in between). */
  const navigate = useCallback(
    (dir: 1 | -1): void => {
      const current = openIndexRef.current;
      if (current === null) return;
      const next = current + dir;
      if (next < 0 || next >= members.length) return;
      const now = performance.now();
      if (now - lastSwitchRef.current < 320) return;
      lastSwitchRef.current = now;
      lastOpenRef.current = next;
      setOpenIndex(next);
    },
    [members.length],
  );

  /*
    Closing is now just a state change. The rail had to scroll an off-screen slot back
    into view first so the portrait had somewhere visible to fly to; a tree node keeps
    its place in the page, so the photo always flies home to the tile it came from.
  */
  const close = useCallback((): void => setOpenIndex(null), []);
  const togglePhase = useCallback((): void => setPhase((p) => (p === "name" ? "role" : "name")), []);

  // While open: page scroll paused, Esc closes.
  // The lock itself (Lenis + <body>, never <html> — see useScrollLock) is
  // shared with every other overlay on the site, so this can't cancel one
  // of theirs, or vice versa, if two ever end up open at once.
  useScrollLock(openIndex !== null);

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") navigate(1);
      else if (e.key === "ArrowLeft") navigate(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openIndex, close, navigate]);

  useSpotlightSwipe({ stageRef, enabled: openIndex !== null, dragX, onSwipe: navigate, reduce });

  // Focus: into the spotlight on open, back to the same tile on close.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const id = window.requestAnimationFrame(() => {
      if (openIndex !== null) {
        stage.querySelector<HTMLElement>("[data-team-portrait]")?.focus({ preventScroll: true });
      } else if (lastOpenRef.current !== null) {
        const slug = members[lastOpenRef.current]?.slug;
        if (slug) stage.querySelector<HTMLElement>(`[data-team-tile="${slug}"]`)?.focus({ preventScroll: true });
        lastOpenRef.current = null;
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [openIndex, members]);

  const member = openIndex === null ? null : members[openIndex];

  /*
    The tree owns where tiles sit; the tile owns what they look like and what a click
    does. This is the seam between them — see team-tile-node.tsx.
  */
  const renderCard = useCallback(
    ({ member: node, index, node: laidOut }: { member: TreeNode; index: number; node: LaidOutNode }) => (
      <TeamTileNode member={node} index={index} height={laidOut.h} openIndex={openIndex} onOpen={open} />
    ),
    [openIndex, open],
  );

  return (
    <MotionConfig reducedMotion="user">
      <section ref={stageRef} aria-label="Our team" data-team-stage className="relative bg-[#030712] text-white">
        {/* Ambient wash behind the tree. Static: nothing here reacts to scroll. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[60svh]"
          style={{ background: "radial-gradient(58% 100% at 50% 0%, rgba(123,97,255,0.15), transparent 72%)" }}
        />

        <div className="mx-auto w-full max-w-[1320px]" style={{ paddingInline: GUTTER }}>
          {/* Header: eyebrow, the tick ruler, and the roster count. */}
          <div
            className="flex items-center justify-between gap-6"
            style={{ paddingTop: TOP_BAR, paddingBottom: "clamp(2rem, 6svh, 4.5rem)" }}
          >
            <span
              className="whitespace-nowrap text-[0.68rem] uppercase tracking-[0.22em] text-white/45"
              style={{ fontFamily: TEXT_FONT }}
            >
              ( {eyebrow} )
            </span>

            <TeamRuler count={members.length} progress={progress} openIndex={openIndex} />

            <span
              className="whitespace-nowrap text-[0.68rem] uppercase tabular-nums tracking-[0.22em] text-white/45"
              style={{ fontFamily: TEXT_FONT }}
            >
              {String(members.length).padStart(2, "0")}
            </span>
          </div>

          {/*
            One LayoutGroup around both the tree and the spotlight: the shared layoutId
            morph only works while the tile and the open portrait are in the same group.
          */}
          <LayoutGroup id="team">
            <TeamTree
              members={nodes}
              renderCard={renderCard}
              onReveal={handleReveal}
              className="pb-[clamp(3rem,11svh,7rem)]"
            />

            {/*
              The spotlight, fixed to the viewport. The rail version could be absolute
              inside a pinned one-screen stage; a tree is as tall as it needs to be, so
              the overlay is what keeps the portrait centred on screen instead.
              SPOTLIGHT_BOX's offsets and SPOTLIGHT_BOX_H are both measured against a
              100svh box, which is exactly what this is.
            */}
            <AnimatePresence>
              {member ? (
                <motion.div
                  key="spotlight"
                  className="fixed inset-x-0 top-0 z-40 isolate overflow-clip"
                  style={{ height: "100svh", touchAction: "pan-y" }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.35, ease: EASE } }}
                  exit={{ opacity: 0, transition: { duration: 0.3, ease: EASE, delay: 0.1 } }}
                >
                  {/* Opaque plate: the tree behind must not read through the photo. */}
                  <div aria-hidden className="absolute inset-0 -z-10 bg-[#030712]" />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 -z-10"
                    style={{
                      background: `radial-gradient(60% 55% at 50% 50%, ${phase === "role" ? "rgba(34,168,255,0.16)" : "rgba(123,97,255,0.16)"}, transparent 70%)`,
                      transition: "background 0.9s ease",
                    }}
                  />

                  {/* Close */}
                  <div
                    data-team-chrome
                    className="absolute z-30 flex h-11 w-11 items-center justify-center"
                    style={{ top: TOP_BAR, right: GUTTER }}
                  >
                    <motion.button
                      type="button"
                      aria-label="Close and back to the team"
                      data-cursor="magnetic"
                      onClick={close}
                      initial={{ opacity: 0, scale: 0.6, rotate: -90 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0, transition: { duration: 0.6, ease: EASE, delay: 0.25 } }}
                      exit={{ opacity: 0, scale: 0.6, rotate: 90, transition: { duration: 0.3, ease: EASE } }}
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.06] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] transition-colors duration-300 hover:bg-white/[0.12] focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_1px_rgba(124,233,255,0.8)]"
                    >
                      <X aria-hidden className="h-5 w-5" />
                    </motion.button>
                  </div>

                  {/* Filled word behind the photo */}
                  <SpotlightBackdrop
                    layer="fill"
                    member={member}
                    phase={phase}
                    pointer={pointer}
                    dragX={dragX}
                    nameTint={NAME_TINT}
                    roleTint={ROLE_TINT}
                  />

                  <SpotlightPortrait
                    key={member.slug}
                    member={member}
                    phase={phase}
                    onToggle={togglePhase}
                    pointer={pointer}
                    roleCue={roleCue}
                    dragX={dragX}
                  />

                  {/* Outlined copy in front of the photo */}
                  <SpotlightBackdrop
                    layer="outline"
                    member={member}
                    phase={phase}
                    pointer={pointer}
                    dragX={dragX}
                    nameTint={NAME_TINT}
                    roleTint={ROLE_TINT}
                  />

                  <AnimatePresence>
                    {phase === "role" && openIndex !== null ? (
                      <TeamCard key={`card-${member.slug}`} member={member} index={openIndex} total={members.length} />
                    ) : null}
                  </AnimatePresence>

                  {/* Previous / next (swipe, trackpad and arrow keys do the same) */}
                  {openIndex !== null ? (
                    <motion.div
                      data-team-chrome
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay: 0.45 } }}
                      exit={{ opacity: 0, y: 12, transition: { duration: 0.25 } }}
                      className="absolute z-30 flex gap-2"
                      style={{ right: GUTTER, bottom: "clamp(1.25rem, 5svh, 2.75rem)" }}
                    >
                      {([-1, 1] as const).map((dir) => {
                        const disabled = dir < 0 ? openIndex === 0 : openIndex === members.length - 1;
                        return (
                          <button
                            key={dir}
                            type="button"
                            aria-label={dir < 0 ? "Previous team member" : "Next team member"}
                            data-cursor="magnetic"
                            disabled={disabled}
                            onClick={() => navigate(dir)}
                            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.04] text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] transition-[background-color,color,opacity] duration-300 hover:bg-white/[0.1] hover:text-white focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_1px_rgba(124,233,255,0.7)] disabled:pointer-events-none disabled:opacity-30"
                          >
                            {dir < 0 ? <ArrowLeft aria-hidden className="h-4 w-4" /> : <ArrowRight aria-hidden className="h-4 w-4" />}
                          </button>
                        );
                      })}
                    </motion.div>
                  ) : null}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </LayoutGroup>
        </div>
      </section>
    </MotionConfig>
  );
}
