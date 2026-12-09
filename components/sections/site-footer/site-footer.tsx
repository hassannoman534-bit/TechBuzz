"use client";

import { useRef, useSyncExternalStore } from "react";
import { motion, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useLenis } from "lenis/react";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import { LiquidButton } from "@/components/ui/liquid-button";
import { RollLink } from "./roll-link";
import { HalftoneWordmark } from "./halftone-wordmark";
import { LocalTime } from "./local-time";
import { SocialChip } from "./social-chip";
import { SocialIcon } from "./social-icons";
import { FooterCurve } from "./footer-curve";
import { footerContent, type FooterContent } from "./footer.config";

type SiteFooterProps = {
  content?: FooterContent;
  className?: string;
  /** Background of the section directly above the footer (the curved edge uses it) */
  curveColor?: string;
};

/* Eased ramp (no visible banding) from the page colour to transparent */
const edgeRamp = (c: string) =>
  `linear-gradient(to bottom, ${c} 0%, color-mix(in srgb, ${c} 88%, transparent) 22%, color-mix(in srgb, ${c} 60%, transparent) 46%, color-mix(in srgb, ${c} 28%, transparent) 70%, color-mix(in srgb, ${c} 8%, transparent) 88%, transparent 100%)`;

/* Section labels: sentence case, no tracked small caps. */
const label = "text-[0.8rem] font-medium text-[#f4f3ff]/35";

/* Hover underline that grows from the left. One background, no layout work. */
const underline = cn(
  "bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat",
  "transition-[background-size,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
  "hover:bg-[length:100%_1px] hover:text-[#f4f3ff] motion-reduce:transition-none",
);

/* The heading has to carry its own face, weight, leading and colour inline: the
   unlayered h1..h6 rule in globals.css sits outside @layer, so it beats every
   Tailwind utility. Remove once that rule moves into @layer base. */
const headingStyle = {
  fontFamily: "var(--font-outfit), 'Helvetica Neue', Arial, sans-serif",
  fontWeight: 600,
  lineHeight: 1.04,
  color: "#f4f3ff",
} as const;

/* A value that never changes during a session: no store to subscribe to. */
const subscribeNever = () => () => {};
const readYear = (): number => new Date().getFullYear();
const readYearOnServer = (): number => 2026;

/**
 * Curtain-reveal footer: the page scrolls away and uncovers this panel underneath.
 * An editorial grid separated by hairlines sits over the wordmark, which is printed
 * as a field of halftone dots that part around the pointer. All reveal motion is
 * driven by one smoothed scroll value, transform and opacity only.
 */
export function SiteFooter({ content = footerContent, className, curveColor = "#030712" }: SiteFooterProps) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotionSafe();
  const lenis = useLenis();

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 170, damping: 34, mass: 0.35, restDelta: 0.0002 });
  const settled = useMotionValue(1);
  const p: MotionValue<number> = reduce ? settled : smooth;

  const drift = useTransform(p, [0, 1], ["14vh", "0vh"]);
  // Top-edge dissolve: a page-coloured gradient pinned to the footer's top edge. It tracks the real
  // (unsmoothed) scroll, stays full while the edge is on screen and fades out before the footer
  // settles, so the panel is never dimmed at rest. Opacity only (compositor), no per-frame paint.
  const edgeFade = useTransform(scrollYProgress, [0, 0.5, 0.92], [1, 1, 0]);
  const fade = useTransform(p, [0, 0.6], [0.2, 1]);

  // Read the year on the client only: `new Date()` during render blocks the prerender
  // under Next's Cache Components, and setting it from an effect trips
  // react-hooks/set-state-in-effect. useSyncExternalStore gives the server a fixed
  // snapshot, so server and client markup match, then reports the real year. Same
  // pattern the pricing dialog uses for its client-only flag.
  const year = useSyncExternalStore(subscribeNever, readYear, readYearOnServer);
  const n = content.socials.length;

  const toTop = (): void => {
    if (lenis) lenis.scrollTo(0, { duration: reduce ? 0 : 1.2 });
    else window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <footer
      ref={ref}
      aria-label="Site footer"
      className={cn(
        "relative h-(--footer-h) [--footer-h:clamp(560px,100svh,1000px)] [--edge-fade:clamp(140px,26svh,280px)]",
        "[clip-path:polygon(0_0,100%_0,100%_100%,0_100%)]",
        "[@media(max-height:599px)]:h-auto [@media(max-height:599px)]:[clip-path:none]",
        className,
      )}
    >
      {!reduce && <FooterCurve progress={p} color={curveColor} />}
      <motion.div
        aria-hidden
        style={{ opacity: edgeFade, backgroundImage: edgeRamp(curveColor) }}
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-(--edge-fade) will-change-[opacity]"
      />
      <div
        data-footer-panel
        style={{ backgroundColor: content.halftone.surface }}
        className="fixed inset-x-0 bottom-0 isolate flex h-(--footer-h) flex-col overflow-hidden text-[#f4f3ff] [@media(max-height:599px)]:relative [@media(max-height:599px)]:h-auto"
      >
        {/* Depth: shadow under the departing page, glows behind the type */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 bg-[linear-gradient(180deg,rgb(0_0_0/0.55),transparent)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(70%_55%_at_50%_100%,rgb(123_97_255/0.24),rgb(34_216_255/0.05)_55%,transparent_100%)]" />
        <div aria-hidden className="pointer-events-none absolute -z-10 left-[8%] top-[18%] size-[36vmax] rounded-full bg-[radial-gradient(circle,rgb(123_97_255/0.16),transparent_65%)]" />
        <div aria-hidden className="pointer-events-none absolute -z-10 right-[4%] top-[30%] size-[28vmax] rounded-full bg-[radial-gradient(circle,rgb(34_216_255/0.08),transparent_65%)]" />

        <motion.div
          data-footer-content
          style={{ y: drift, opacity: fade }}
          className={cn(
            "flex flex-1 flex-col justify-end gap-[clamp(1rem,2.6svh,2rem)] font-footer-text will-change-transform",
            "px-[clamp(1.1rem,3.4vw,3.5rem)] pt-[clamp(1.5rem,5svh,3rem)]",
          )}
        >
          {/* Headline and the one primary action */}
          <div className="grid gap-x-8 gap-y-[clamp(1.1rem,2.6svh,1.75rem)] md:grid-cols-12 md:items-end">
            <h2
              style={headingStyle}
              className="col-span-full max-w-[11em] text-balance text-[clamp(1.9rem,4vw,4rem)] tracking-[-0.035em] md:col-span-7"
            >
              {content.tagline.before}
              {content.tagline.highlight}
              {content.tagline.after}
            </h2>
            <div className="col-span-full md:col-span-5 md:flex md:justify-end">
              <LiquidButton
                href={content.cta.href}
                variant="primary"
                size="lg"
                glowColor="violet"
                trailingIcon={<ArrowUpRight className="size-4" aria-hidden />}
              >
                {content.cta.label}
              </LiquidButton>
            </div>
          </div>

          <div aria-hidden className="h-px bg-gradient-to-r from-white/0 via-white/12 to-white/0" />

          {/* Contact, menu, studio */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-[clamp(1.1rem,2.6svh,1.75rem)] md:grid-cols-12 md:gap-x-8">
            <div className="col-span-2 md:col-span-5">
              <p className={label}>Contact</p>
              <ul className="mt-3 space-y-1.5 text-[0.95rem] text-[#f4f3ff]/80">
                <li>
                  <a href={`mailto:${content.email}`} className={underline}>
                    {content.email}
                  </a>
                </li>
                <li>
                  <a
                    href={content.whatsapp.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(underline, "inline-flex items-center gap-2")}
                  >
                    <SocialIcon name="whatsapp" className="size-3.5 text-[rgb(90_230_140)]" />
                    {content.whatsapp.label}
                  </a>
                </li>
                {content.phones.map((ph) => (
                  <li key={ph.href} className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[0.8rem] text-[#f4f3ff]/40">{ph.label}</span>
                    <a href={ph.href} className={cn(underline, "tabular-nums")}>
                      {ph.display}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <nav aria-label="Footer" className="md:col-span-3">
              <p className={label}>Menu</p>
              <ul className="mt-3 space-y-0.5 text-[0.95rem] text-[#f4f3ff]/80">
                {content.nav.map((l) => (
                  <li key={l.label}>
                    <RollLink href={l.href} className="hover:text-[#f4f3ff]">
                      {l.label}
                    </RollLink>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="md:col-span-4">
              <p className={label}>{content.studio.label}</p>
              <a
                href={content.studio.mapHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 block text-[0.95rem] leading-[1.55] text-[#f4f3ff]/80 transition-colors hover:text-[#f4f3ff] motion-reduce:transition-none"
              >
                {content.studio.lines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </a>
              <p className="mt-3 flex items-center gap-2 text-[0.82rem] text-[#f4f3ff]/45">
                <span aria-hidden className="relative flex size-1.5">
                  <span className="absolute inset-0 animate-ping rounded-full bg-[#2cf5b0]/60 motion-reduce:animate-none" />
                  <span className="relative size-1.5 rounded-full bg-[#2cf5b0]" />
                </span>
                <LocalTime timeZone={content.studio.timeZone} zoneLabel={content.studio.zoneLabel} />
              </p>
            </div>
          </div>

          <div aria-hidden className="h-px bg-gradient-to-r from-white/0 via-white/12 to-white/0" />

          {/* Socials, copyright, back to top */}
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
            <ul aria-label="Social media" className="flex flex-wrap gap-2.5 md:gap-3">
              {content.socials.map((s, i) => (
                <SocialChip key={s.label} social={s} progress={p} range={[0.5 + (i * 0.3) / n, 0.72 + (i * 0.3) / n]} />
              ))}
            </ul>
            <div className="flex w-full items-center justify-between gap-6 lg:w-auto lg:justify-end lg:gap-8">
              <p className="text-[0.82rem] text-[#f4f3ff]/45">
                © {content.copyright.since} to {year} {content.copyright.name}.
                <span className="hidden sm:inline"> {content.copyright.suffix}</span>
              </p>
              <LiquidButton
                variant="outline"
                size="sm"
                trailingIcon={<ArrowUp className="size-3.5" aria-hidden />}
                onClick={toTop}
              >
                Back to top
              </LiquidButton>
            </div>
          </div>
        </motion.div>

        {/* The wordmark, printed in halftone dots and cropped by the bottom edge */}
        {/* 18.1vw is not a taste number: a width-filling "techbuzz" has a cap height
            of 0.193 of its width in Outfit, and 0.193 x (1 - 0.06 crop) = 0.181. So the
            band is exactly the visible part of the word at the crop the config asks
            for, and the word lands edge to edge with its baseline just under the cut.
            That height is what the band asks for, not what it insists on: min-h-0 lets
            it shrink into the room the panel actually has. Pinned at its full height on
            a short viewport it overflowed the panel and was cut by the overflow instead,
            which at 1909x631 left a third of the cap on screen and the word unreadable.
            Shrinking hands the real height to the wordmark, whose own MAX_CROP shrinks
            the type once cropping alone would take too much of it. */}
        <div className="relative mt-[clamp(0.6rem,1.6svh,1.25rem)] h-[clamp(60px,min(18.1vw,42svh),350px)] min-h-0">
          {/* `surface` dresses the panel, not the dots: the canvas is transparent so
              the panel's violet and ion glows read through the word. */}
          <HalftoneWordmark
            text={content.wordmark}
            reduced={reduce}
            ink={content.halftone.ink}
            warm={content.halftone.warm}
            weight={content.halftone.weight}
            tracking={content.halftone.tracking}
            gapRange={content.halftone.gapRange}
            gapPerSize={content.halftone.gapPerSize}
            radius={content.halftone.radius}
            push={content.halftone.push}
            warmthSpan={content.halftone.warmthSpan}
            crop={content.halftone.crop}
          />
        </div>
      </div>
    </footer>
  );
}
