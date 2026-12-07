import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { beliefLetter, PAPER, SHEET } from "./belief-letter.config";

/** A length in the 1280 wide reference space, as a share of the sheet's width. */
function u(px: number): string {
  return `${((px / SHEET.refW) * 100).toFixed(3)}cqw`;
}

type LetterPaperProps = {
  className?: string;
  style?: CSSProperties;
};

/**
 * The belief letter as real HTML: one sheet, used on the page and in the reader.
 *
 * It replaces a three.js sheet that painted this layout into a texture, plus
 * an HTML stand-in shown until the texture was ready. The two never matched in
 * size, so the letter visibly jumped when they swapped, and the WebGL sheet
 * cost a context, a supersampled texture upload and a full stage canvas.
 *
 * The outer box is a size container and every measurement inside is `cqw`, a
 * share of the sheet's width, taken from the 1280 by 1810 layout the painted
 * sheet used. So the letter keeps its proportions at any size, and the reader
 * is simply this component drawn wider.
 */
export function LetterPaper({ className, style }: LetterPaperProps): React.ReactElement {
  const body = beliefLetter.body.filter(Boolean);
  return (
    <div
      className={cn("relative w-full", className)}
      style={{ containerType: "inline-size", aspectRatio: `1 / ${SHEET.ratio}`, ...style }}
    >
      <article
        className="absolute inset-0 flex flex-col overflow-hidden rounded-[2px] text-left"
        style={{
          padding: u(112),
          background: [
            "radial-gradient(70% 55% at 26% 14%, rgba(255,255,255,0.5), rgba(255,255,255,0) 72%)",
            "linear-gradient(180deg, rgba(60,72,103,0.06), rgba(60,72,103,0) 12%, rgba(60,72,103,0) 88%, rgba(60,72,103,0.09))",
            `linear-gradient(150deg, ${PAPER.stockLight} 0%, ${PAPER.stockMid} 52%, ${PAPER.stockShade} 100%)`,
          ].join(","),
        }}
      >
        {/* Fibre. Static, very low contrast. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: "url(/assets/brand/grain.png)",
            backgroundSize: `${u(256)} ${u(256)}`,
            opacity: 0.14,
            mixBlendMode: "multiply",
          }}
        />

        {/* The vertical word holding the right margin. */}
        <span
          aria-hidden
          className="pointer-events-none absolute select-none"
          style={{
            right: u(58),
            top: u(150),
            color: PAPER.goldPale,
            opacity: 0.55,
            fontFamily: "var(--font-syne), sans-serif",
            fontWeight: 600,
            fontSize: u(126),
            letterSpacing: u(15),
            lineHeight: 1,
            writingMode: "vertical-rl",
          }}
        >
          {beliefLetter.verticalWord.toUpperCase()}
        </span>

        <div className="relative" style={{ paddingRight: u(150) }}>
          <span
            className="block"
            style={{
              color: PAPER.ink,
              fontFamily: "var(--font-syne), sans-serif",
              fontWeight: 600,
              fontSize: u(40),
              letterSpacing: "0.28em",
              lineHeight: 1.2,
            }}
          >
            {beliefLetter.letterhead.toUpperCase()}
          </span>
          <span
            aria-hidden
            className="block"
            style={{
              marginTop: u(22),
              height: `max(1px, ${u(2.5)})`,
              width: u(250),
              background: `linear-gradient(90deg, ${PAPER.gold}, rgba(87,72,201,0.15))`,
            }}
          />

          <span
            className="block"
            style={{
              marginTop: u(84),
              color: PAPER.gold,
              fontFamily: "var(--font-newsreader), Georgia, serif",
              fontStyle: "italic",
              fontSize: u(38),
              lineHeight: 1.2,
            }}
          >
            {beliefLetter.label}
          </span>

          <div
            style={{
              marginTop: u(30),
              color: PAPER.ink,
              fontFamily: "var(--font-newsreader), Georgia, serif",
              fontSize: u(50),
              lineHeight: 1.66,
            }}
          >
            {body.map((para, i) => (
              <p key={para.slice(0, 24)} style={{ marginTop: i === 0 ? 0 : u(51) }}>
                {para}
              </p>
            ))}
          </div>
        </div>

        <div className="relative mt-auto flex items-end justify-between" style={{ paddingRight: u(150), paddingTop: u(40) }}>
          <div>
            <span
              aria-hidden
              className="block"
              style={{
                height: "1px",
                width: u(240),
                background: "linear-gradient(90deg, rgba(87,72,201,0.55), rgba(87,72,201,0))",
              }}
            />
            <span
              className="block"
              style={{
                marginTop: u(36),
                color: PAPER.ink,
                fontFamily: "var(--font-caveat), cursive",
                fontWeight: 600,
                fontSize: u(90),
                lineHeight: 1,
              }}
            >
              {beliefLetter.signature}
            </span>
            <span
              className="block"
              style={{
                marginTop: u(18),
                color: PAPER.inkSoft,
                fontFamily: "var(--font-inter-tight), sans-serif",
                fontSize: u(27),
                letterSpacing: u(5),
                lineHeight: 1,
              }}
            >
              {beliefLetter.place.toUpperCase()}
            </span>
          </div>

          {/* The seal, opposite the signature. */}
          <span
            aria-hidden
            className="flex shrink-0 items-center justify-center rounded-full"
            style={{
              width: u(120),
              height: u(120),
              marginBottom: u(30),
              border: `max(1.5px, ${u(3)}) solid ${PAPER.gold}b8`,
              boxShadow: `inset 0 0 0 max(1px, ${u(1.5)}) ${PAPER.gold}55`,
              color: PAPER.gold,
              fontFamily: "var(--font-syne), sans-serif",
              fontWeight: 600,
              fontSize: u(40),
              letterSpacing: "0.04em",
            }}
          >
            {beliefLetter.monogram}
          </span>
        </div>
      </article>
    </div>
  );
}
