"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { ArrowUpRight, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFinePointer } from "@/lib/use-fine-pointer";
import type { Result } from "./results.config";
import { BY_LINE } from "./results.config";
import { CountUp } from "./count-up";
import { NAV_GLASS } from "./glass";
import { RiseWords } from "./rise-words";

type ResultsFoodProps = {
  sultan: Result;
  qissah: Result;
  onSelect: (r: Result) => void;
};

/**
 * The FoodBuzz band: Sultan Yakhni Pulao on its own food photography, Qissah in its black and
 * gold. Each card tilts a little toward the pointer (transform on the card, written from a ref)
 * and opens the full result; the case study link inside goes to the frosted folder page.
 */
export function ResultsFood({ sultan, qissah, onSelect }: ResultsFoodProps) {
  return (
    <section className="relative mx-auto max-w-[1440px] px-[clamp(1.25rem,5vw,4rem)] pt-[clamp(5rem,12vh,9rem)]">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div>
          <p className="mb-5 font-footer-text text-[0.72rem] uppercase tracking-[0.22em] text-white/45">( Food, with FoodBuzz )</p>
          <RiseWords lines={["Restaurants people", "queue for."]} accentFrom={1} className="text-[clamp(2.4rem,5.6vw,5rem)] text-white" />
        </div>
        <p className="max-w-[36ch] font-footer-text text-[0.95rem] leading-[1.55] text-white/55">
          {BY_LINE.foodbuzz}. Ratings, reviews and views are public: search either restaurant and check them.
        </p>
      </div>

      <div className="mt-12 grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <FoodCard result={sultan} onSelect={onSelect} variant="photo" />
        <FoodCard result={qissah} onSelect={onSelect} variant="gold" />
      </div>
    </section>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="relative inline-flex" aria-label={`${rating} out of 5 on Google`}>
      <span className="flex gap-0.5 text-white/20">
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} size={16} fill="currentColor" strokeWidth={0} />
        ))}
      </span>
      <span className="absolute inset-y-0 left-0 flex gap-0.5 overflow-hidden text-[#f5c451]" style={{ width: `${(rating / 5) * 100}%` }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} size={16} fill="currentColor" strokeWidth={0} className="shrink-0" />
        ))}
      </span>
    </span>
  );
}

function FoodCard({ result: r, onSelect, variant }: { result: Result; onSelect: (r: Result) => void; variant: "photo" | "gold" }) {
  const card = useRef<HTMLDivElement>(null);
  const fine = useFinePointer();
  const rating = Number(r.metrics.find((m) => m.label === "Google rating")?.value ?? 0);
  const reviews = r.metrics.find((m) => m.label === "Google reviews")?.value;
  const rest = r.metrics.filter((m) => m.label !== "Google rating" && m.label !== "Google reviews").slice(0, 2);

  const tilt = (e: React.PointerEvent) => {
    if (!fine || !card.current) return;
    const b = card.current.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width - 0.5;
    const y = (e.clientY - b.top) / b.height - 0.5;
    card.current.style.transform = `perspective(1400px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg)`;
  };
  const reset = () => {
    if (card.current) card.current.style.transform = "";
  };

  return (
    <div
      ref={card}
      role="button"
      tabIndex={0}
      onClick={() => onSelect(r)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(r);
        }
      }}
      onPointerMove={tilt}
      onPointerLeave={reset}
      className={cn(
        "group relative flex min-h-[clamp(30rem,70svh,40rem)] cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border p-[clamp(1.5rem,3vw,2.5rem)] transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)]",
        variant === "gold" ? "border-[#d8b26a]/25 bg-[#0a0805]" : "border-white/10 bg-[#04080f]",
      )}
    >
      {variant === "photo" && r.photo ? (
        <>
          <Image src={r.photo} alt="" fill sizes="(min-width:1024px) 55vw, 100vw" className="object-cover opacity-70 transition-transform duration-700 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]" />
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,7,18,0.35),rgba(3,7,18,0.55)_45%,rgba(3,7,18,0.95))]" />
        </>
      ) : (
        <>
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(80%_60%_at_85%_0%,rgba(216,178,106,0.32),transparent_65%),radial-gradient(60%_50%_at_0%_100%,rgba(138,90,30,0.25),transparent_70%)]" />
        </>
      )}

      <div className="relative flex items-start justify-between gap-4">
        <p className="font-footer-text text-[0.72rem] uppercase tracking-[0.2em] text-white/60">{r.place}</p>
        <span className={cn(NAV_GLASS, "rounded-full px-3 py-1.5 font-footer-text text-[0.72rem] text-white/80")}>with FoodBuzz</span>
      </div>

      {variant === "gold" && (
        <div className="relative my-8 w-[min(100%,26rem)] overflow-hidden rounded-[14px] border border-[#d8b26a]/25 bg-black/40">
          <Image src="/assets/portfolio/case/qissah/profile.webp" alt="The qissahpk Instagram profile: 470 posts and 5,121 followers" width={646} height={206} className="h-auto w-full" />
        </div>
      )}

      <div className="relative">
        <h3 className="font-footer-display text-[clamp(1.6rem,3vw,2.3rem)] font-medium tracking-[-0.03em] text-white">{r.client}</h3>
        <p
          className={cn(
            "mt-3 bg-gradient-to-b bg-clip-text font-footer-display text-[clamp(4rem,10vw,8rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-transparent",
            variant === "gold" ? "from-[#fff5de] to-[#d8b26a]" : "from-white to-[#9dffdf]",
          )}
        >
          <CountUp value={r.headline.value} />
        </p>
        <p className="mt-2 font-footer-text text-[1rem] text-white/70">{r.headline.label}</p>

        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/15 pt-5 font-footer-text text-[0.88rem] text-white/75">
          {rating > 0 && (
            <span className="flex items-center gap-2">
              <Stars rating={rating} />
              <span className="tabular-nums text-white">{rating}</span>
            </span>
          )}
          {reviews && (
            <span>
              <span className="tabular-nums text-white">{reviews}</span> Google reviews
            </span>
          )}
          {rest.map((m) => (
            <span key={m.label}>
              <span className="tabular-nums text-white">{m.value}</span> {m.label}
            </span>
          ))}
        </div>

        {r.caseStudy && (
          <Link
            href={r.caseStudy}
            onClick={(e) => e.stopPropagation()}
            className="mt-6 inline-flex items-center gap-1.5 font-footer-text text-[0.9rem] text-white underline decoration-white/30 underline-offset-[6px] transition-colors hover:decoration-white"
          >
            Open the case study <ArrowUpRight size={15} />
          </Link>
        )}
      </div>
    </div>
  );
}
