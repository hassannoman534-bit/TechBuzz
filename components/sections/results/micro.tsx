import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type MicroProps = {
  children: ReactNode;
  /** Draws the hairline and the lit dot before the text. */
  rule?: boolean;
  className?: string;
};

/**
 * Every small label on the page: the section eyebrows, the counts, the captions under a figure.
 * One treatment, so they read as a system rather than as leftover text. Letterspaced caps, tabular
 * numerals, and an optional hairline that fades into a lit dot.
 */
export function Micro({ children, rule, className }: MicroProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 font-footer-text text-[0.68rem] font-medium uppercase leading-none tracking-[0.26em] text-white/45 tabular-nums",
        className,
      )}
    >
      {rule && (
        <span aria-hidden className="flex items-center gap-1.5">
          <span className="h-px w-[clamp(1rem,2.5vw,2.25rem)] bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.35))]" />
          <span className="h-[3px] w-[3px] rounded-full bg-[#22d8ff] shadow-[0_0_6px_rgba(34,216,255,0.9)]" />
        </span>
      )}
      <span className="pt-px">{children}</span>
    </span>
  );
}
