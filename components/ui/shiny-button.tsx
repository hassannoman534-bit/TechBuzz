"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SHINY_IDLE_SPIN } from "@/lib/feature-flags";
import "./shiny-button.css";

/**
 * The site's button. Native rebuild of the 21st.dev shiny-cta.
 *
 * The look is the source's: a conic highlight travelling round the rim, a band
 * of dots masked to that arc, a sweep across the face, and a pool of accent
 * that breathes behind the label on hover.
 *
 * What was changed from the source, and why each one had to change:
 *
 * - **It keeps the liquid button's API exactly.** Same variants, sizes,
 *   glowColor, leadingIcon, trailingIcon, fullWidth and href. The site has 24
 *   call sites across 17 files; none of them change, and the heights still read
 *   2.25 / 2.75 / 3.5rem so no layout shifts by a pixel.
 * - **No Google Fonts.** The source opened with
 *   `@import url("https://fonts.googleapis.com/...Inter")` and then set
 *   `font-family: "Inter"`. Every face on this site is self-hosted through
 *   next/font/local against @fontsource, and Turbopack cannot reach Google's
 *   CDN at build time. The button inherits the page's face instead.
 * - **No styled-jsx.** The source shipped a `<style jsx>` block inside the
 *   component, so every button on a page carried its own copy of the whole
 *   stylesheet, and the four @property rules were redeclared each time. The
 *   rules live in shiny-button.css, parsed once.
 * - **The idle spin is off by default** (SHINY_IDLE_SPIN in lib/feature-flags).
 *   The source leaves its base rotation running forever on every button. That
 *   animates --gradient-angle, which repaints the conic border and re-masks the
 *   dot band every frame, on every CTA on the page, whether or not anyone is
 *   looking at it. Measured on /pricing, which carries the most buttons: see
 *   the delivery note. The four @property declarations are `inherits: false`,
 *   which is what keeps the cost on the button instead of restyling the whole
 *   subtree, the same fix the atmosphere needed.
 * - **Hover is behind (hover: hover) and (pointer: fine)**, so a tap on a phone
 *   does not leave a button stuck in its lit state. Focus-visible lights it on
 *   every input, which is what a keyboard user needs.
 * - **Reduced motion gets a still button**, not a frozen one: nothing turns, and
 *   the highlight is parked at the hover offset so the rim reads as lit rather
 *   than as a sweep stopped halfway. The source had no reduced-motion path.
 * - **`:active` is scale 0.97**, the site's press, not the source's 1px nudge.
 * - **-webkit-mask-image** alongside mask-image, for Safari.
 *
 * Browsers without @property (none current) simply get a static rim: the conic
 * gradient still paints, it just never advances.
 */

export type ShinyButtonVariant = "primary" | "secondary" | "outline" | "glow";
export type ShinyButtonSize = "sm" | "md" | "lg";
export type ShinyGlowColor = "cyan" | "violet" | "blue" | "emerald";

type CommonProps = {
  variant?: ShinyButtonVariant;
  size?: ShinyButtonSize;
  /** Accent for the rim highlight, the sweep and the focus ring. */
  glowColor?: ShinyGlowColor;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  fullWidth?: boolean;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
};

type LinkProps = Omit<ComponentProps<typeof Link>, keyof CommonProps | "href">;
type NativeButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof CommonProps>;

export type ShinyButtonProps =
  | (CommonProps & LinkProps & { href: string })
  | (CommonProps & NativeButtonProps & { href?: undefined });

const GLOW_RGB: Record<ShinyGlowColor, string> = {
  cyan: "34 216 255",
  violet: "123 97 255",
  blue: "91 124 255",
  emerald: "44 245 176",
};

export function ShinyButton(props: ShinyButtonProps): React.ReactElement {
  const {
    variant = "primary",
    size = "md",
    glowColor = "cyan",
    leadingIcon,
    trailingIcon,
    fullWidth = false,
    children,
    className,
    style,
    ...rest
  } = props;

  const classes = cn("sh", `sh-${size}`, `sh-${variant}`, fullWidth && "sh-full", className);
  const mergedStyle = {
    ["--sh-glow" as string]: GLOW_RGB[glowColor],
    ...(SHINY_IDLE_SPIN ? { ["--sh-idle" as string]: "running" } : null),
    ...style,
  } as CSSProperties;

  const inner = (
    <>
      {leadingIcon && <span className="sh-icon">{leadingIcon}</span>}
      <span className="sh-label">{children}</span>
      {trailingIcon && <span className="sh-icon sh-trail">{trailingIcon}</span>}
    </>
  );

  if (props.href !== undefined) {
    const { href, ...linkRest } = rest as LinkProps & { href: string };
    return (
      <Link href={href} className={classes} style={mergedStyle} {...linkRest}>
        {inner}
      </Link>
    );
  }

  const { type = "button", ...buttonRest } = rest as NativeButtonProps;
  return (
    <button type={type} className={classes} style={mergedStyle} {...buttonRest}>
      {inner}
    </button>
  );
}

export default ShinyButton;
