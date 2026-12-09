"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { useLenis } from "lenis/react";
import { ArrowUp } from "lucide-react";
import { CardDeal, type DealCard } from "@/components/ui/card-deal";
import { GlowingText } from "@/components/ui/glowing-text";
import { GlassButton } from "@/components/ui/GlassButton";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { planDeal, type PlanDealContent } from "./plan-deal.config";

type PlanDealProps = {
  content?: PlanDealContent;
  /** Where the closing button takes the visitor. */
  targetId?: string;
};

/**
 * Under the folders on /pricing: the four steps of building a plan, dealt
 * onto the screen as the visitor scrolls, then a way back up to the folders.
 *
 * Cards are dark glass, numbered in lilac. In flight they fill with the
 * brand violet and drain back to glass a beat after landing.
 */
export function PlanDeal({ content = planDeal, targetId = "pricing" }: PlanDealProps): React.ReactElement {
  const reduce = useReducedMotionSafe();
  const lenis = useLenis();

  /*
    The cards mount after the page has settled, not with it. They are about
    900 elements (each card is twelve strips, each a clipped copy of the face)
    a full screen below the folders, and mounting them with the page took the
    frames drawn while /pricing opens from 185 to 145 in five seconds at 4x
    throttle. They mount in idle time once the folders are in, or as soon as
    the visitor scrolls within half a screen of the section, whichever is first.
  */
  const wrapRef = useRef<HTMLDivElement>(null);
  const near = useInView(wrapRef, { once: true, margin: "50% 0px" });
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let id = 0;
    const wait = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") id = window.requestIdleCallback(() => setIdle(true), { timeout: 2000 });
      else setIdle(true);
    }, 1800);
    return () => {
      window.clearTimeout(wait);
      if (id) window.cancelIdleCallback(id);
    };
  }, []);
  const ready = idle || near;

  const cards = useMemo<DealCard[]>(
    () =>
      content.steps.map((s) => ({
        label: `${s.index}. ${s.title}. ${s.line}`,
        content: (
          // The card is the size container, so cqw measures the whole card.
          <div
            className="h-full w-full [container-type:size]"
            style={{
              background: "var(--deal-bg, linear-gradient(155deg, #141a40 0%, #0b0f27 58%, #080b1d 100%))",
              color: "var(--deal-ink, #eef0f7)",
              boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.09), inset 0 1px 0 rgba(255,255,255,0.14)",
            }}
          >
            <div className="flex h-full flex-col justify-between p-[6.5cqw]">
              <span
                className="font-footer-display text-[11cqw] font-medium leading-none tracking-[-0.04em]"
                style={{ color: "var(--deal-mute, #b4a6ff)" }}
              >
                {s.index}
              </span>
              <div>
                <span className="font-footer-display block text-[6.4cqw] font-medium leading-[1.05] tracking-[-0.03em]">
                  {s.title}
                </span>
                <span
                  className="mt-[2.6cqw] block max-w-[78%] text-[3.5cqw] leading-[1.4]"
                  style={{ color: "var(--deal-mute, rgba(238,240,247,0.58))" }}
                >
                  {s.line}
                </span>
              </div>
            </div>
          </div>
        ),
      })),
    [content.steps],
  );

  return (
    <div ref={wrapRef} className="relative bg-[#030712]">
      <CardDeal
        cards={ready ? cards : []}
        columns={2}
        aspect={0.56}
        radius={22}
        length={3.2}
        tint="#7b61ff"
        tintInk="#ffffff"
        curl={100}
        reduce={reduce}
        label={content.heading.join(" ")}
        under={
          <>
            {/* A violet bloom rises from below as the cards land. */}
            <div
              aria-hidden
              className="absolute inset-x-[-20%] bottom-0 h-[110svh]"
              style={{
                opacity: "calc(0.1 + var(--form) * 0.9)",
                transform: "translate3d(0, calc((1 - var(--form)) * 18svh), 0)",
                background:
                  "radial-gradient(55% 62% at 50% 100%, rgba(201,194,255,0.55) 0%, rgba(123,97,255,0.38) 22%, rgba(91,124,255,0.18) 44%, rgba(11,16,48,0.35) 66%, rgba(3,7,18,0) 92%)",
              }}
            />
            {/* The foot fades back to the page, so the footer follows without a seam. */}
            <div
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-[22svh]"
              style={{ background: "linear-gradient(180deg, rgba(3,7,18,0), #030712 92%)" }}
            />
          </>
        }
        over={
          <div
            className="flex h-full items-center justify-center px-5 pb-[6svh] text-center"
            style={{
              opacity: "clamp(0, 1 - (var(--p) - 0.01) * 11, 1)",
              transform: "translate3d(0, calc(clamp(0, var(--p) - 0.01, 0.1) * -60svh), 0)",
            }}
          >
            <GlowingText
              as="h2"
              trigger="view"
              lines={content.heading}
              leading={1.02}
              className="text-[clamp(2.4rem,6vw,4.75rem)] font-medium tracking-[-0.035em]"
            />
          </div>
        }
      />

      <div className="relative flex flex-col items-center gap-5 px-5 pb-[clamp(5rem,12vh,8rem)] pt-[clamp(1rem,4vh,2.5rem)] text-center">
        <p className="font-footer-display text-[clamp(1.6rem,3.2vw,2.5rem)] font-medium leading-[1.1] tracking-[-0.03em] text-white">
          {content.closing}
        </p>
        <GlassButton
          variant="primary"
          size="lg"
          glowColor="violet"
          trailingIcon={<ArrowUp className="size-4" aria-hidden />}
          onClick={() => {
            const target = document.getElementById(targetId);
            if (!target) return;
            if (lenis) lenis.scrollTo(target, { duration: reduce ? 0 : 1.4 });
            else target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
          }}
        >
          {content.cta}
        </GlassButton>
      </div>
    </div>
  );
}

export default PlanDeal;
