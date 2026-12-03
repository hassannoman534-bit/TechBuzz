"use client";

type ResultsMarqueeProps = { names: string[] };

/**
 * A slow strip of client names between the hero and the gallery. CSS transform loop, two
 * copies of the list, paused on hover for fine pointers and frozen under reduced motion.
 */
export function ResultsMarquee({ names }: ResultsMarqueeProps) {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {names.map((n) => (
        <li key={n} className="flex items-center whitespace-nowrap font-footer-display text-[clamp(1.3rem,2.4vw,2rem)] font-medium tracking-[-0.02em] text-white/35">
          <span className="px-[clamp(1rem,2.4vw,2rem)]">{n}</span>
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#22d8ff]/60" />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="tb-results-marquee group relative overflow-hidden border-y border-white/[0.07] py-6 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <p className="sr-only">Clients include {names.join(", ")}.</p>
      <div className="flex w-max motion-safe:animate-[tb-marquee_60s_linear_infinite] [@media(hover:hover)_and_(pointer:fine)]:group-hover:[animation-play-state:paused]">
        {row(true)}
        {row(true)}
      </div>
      <style>{"@keyframes tb-marquee{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}"}</style>
    </div>
  );
}
