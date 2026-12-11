"use client";

import Link from "next/link";
import { useEffect, type ButtonHTMLAttributes, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./liquid-button.css";

/**
 * Liquid glass button, rebuilt natively from the 21st.dev LiquidButton.
 *
 * What changed from the source, and why:
 * - One shared SVG filter for the whole site, added once on first use. The
 *   source put a copy inside every button, so the page had several elements
 *   with the same id.
 * - The refracting filter is a backdrop url(), which only Chromium draws.
 *   Other browsers get a light blur instead of an empty pill.
 * - No radix Slot or cva. A link or a button, picked by href.
 * - Press and hover are CSS transforms, not framer: no JS on hover.
 * - Dark rim set only, tinted with the site's accents per variant.
 */

export type LiquidButtonVariant = "primary" | "secondary" | "outline" | "glow";
export type LiquidButtonSize = "sm" | "md" | "lg";
export type LiquidGlowColor = "cyan" | "violet" | "blue" | "emerald";

type CommonProps = {
  variant?: LiquidButtonVariant;
  size?: LiquidButtonSize;
  /** Accent for the tint, halo and focus ring. */
  glowColor?: LiquidGlowColor;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  fullWidth?: boolean;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
};

type LinkProps = Omit<ComponentProps<typeof Link>, keyof CommonProps | "href">;
type NativeButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof CommonProps>;

export type LiquidButtonProps =
  | (CommonProps & LinkProps & { href: string })
  | (CommonProps & NativeButtonProps & { href?: undefined });

const GLOW_RGB: Record<LiquidGlowColor, string> = {
  cyan: "34 216 255",
  violet: "123 97 255",
  blue: "91 124 255",
  emerald: "44 245 176",
};

const FILTER_ID = "tb-liquid-glass";

/**
 * Adds the filter once per page and marks the document when the browser can
 * draw it. Runs after hydration, so server and client markup match.
 */
function ensureLiquidGlass(): void {
  if (typeof document === "undefined" || document.getElementById(FILTER_ID)) return;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  svg.innerHTML = `<defs><filter id="${FILTER_ID}" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.05 0.05" numOctaves="1" seed="1" result="noise"/>
    <feGaussianBlur in="noise" stdDeviation="2" result="soft"/>
    <feDisplacementMap in="SourceGraphic" in2="soft" scale="60" xChannelSelector="R" yChannelSelector="B" result="bent"/>
    <feGaussianBlur in="bent" stdDeviation="3"/>
  </filter></defs>`;
  document.body.appendChild(svg);

  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands;
  if (brands?.some((b) => /Chromium/i.test(b.brand))) document.documentElement.dataset.liquidGlass = "";
}

export function LiquidButton(props: LiquidButtonProps): React.ReactElement {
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

  useEffect(ensureLiquidGlass, []);

  const classes = cn("lq", `lq-${size}`, `lq-${variant}`, fullWidth && "lq-full", className);
  const mergedStyle = { ["--lq-glow" as string]: GLOW_RGB[glowColor], ...style } as CSSProperties;

  const inner = (
    <>
      <span aria-hidden className="lq-halo" />
      <span aria-hidden className="lq-sheen" />
      <span aria-hidden className="lq-glint" />
      {leadingIcon && <span className="lq-icon">{leadingIcon}</span>}
      <span className="lq-label">{children}</span>
      {trailingIcon && <span className="lq-icon lq-trail">{trailingIcon}</span>}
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

export default LiquidButton;
