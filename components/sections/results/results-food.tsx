"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { ArrowUpRight, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFinePointer } from "@/lib/use-fine-pointer";
import { GlowingText } from "@/components/ui/glowing-text";
import type { Result } from "./results.config";
import { BY_LINE } from "./results.config";
import { CountUp } from "./count-up";
import { NAV_GLASS } from "./glass";
import { Micro } from "./micro";

type ResultsFoodProps = {
  sultan: Result;
  qissah: Result;
  onSelect: (r: Result) => void;
};

type Skin = "aurora" | "gold";

const SKIN: Record<Skin, { frame: string; wash: string; figure: string; capture: string }> = {
  aurora: {
    frame: "border-[#2cf5b0]/20 bg-[#03100c]",
    wash: "bg-[radial-gradient(80%_60%_at_85%_0%,rgba(44,245,176,0.22),transparent_65%),radial-gradient(60%_50%_at_0%_100%,rgba(34,216,255,0.16),transparent_70%)]",
    figure: "from-white to-[#9dffdf]",
    capture: "border-[#2cf5b0]/25",
  },
  gold: {
    frame: "border-[#d8b26a]/25 bg-[#0a0805]",
    wash: "bg-[radial-gradient(80%_60%_at_85%_0%,rgba(216,178,106,0.32),transparent_65%),radial-gradient(60%_50%_at_0%_100%,rgba(138,90,30,0.25),transparent_70%)]",
    figure: "from-[#fff5de] to-[#d8b26a]",
    capture: "border-[#d8b26a]/25",
  },
};

/**
 * The FoodBuzz band. Both restaurants are shown the same way: their own Instagram profile, the
 * figure that followed from the work, and the public numbers anyone can check. No food
 * photography here, since a plate of rice says nothing about the result.
 */
export function ResultsFood({ sultan, qissah, onSelect }: ResultsFoodProps) {
  return (
    <section className="relative mx-auto max-w-[1440px] px-[clamp(1.25rem,5vw,4rem)] pt-[clamp(5rem,12vh,9rem)]">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div>
          <Micro rule className="mb-6">Food, with FoodBuzz</Micro>
          <GlowingText lines={["Restaurants people", "queue for."]} className="text-[clamp(2.4rem,5.6vw,5rem)]" />
        </div>
        <p className="max-w-[36ch] font-footer-text text-[0.95rem] leading-[1.55] text-white/55">
          {BY_LINE.foodbuzz}. Ratings, reviews and view counts are public. Search either restaurant and check.
        </p>
      </div>

      <div className="mt-12 grid gap-5 lg:grid-cols-2">
        <FoodCard
          result={sultan}
          onSelect={onSelect}
          skin="aurora"
          capture="/assets/portfolio/case/sultan-yakhni-pulao/profile.webp"
          captureAlt="The Sultan Yakhni Pulao Instagram profile, showing 359 posts and 4,749 followers"
          captureSize={[664, 193]}
        />
        <FoodCard
          result={qissah}
          onSelect={onSelect}
          skin="gold"
          capture="/assets/portfolio/case/qissah/profile.webp"
          captureAlt="The qissahpk Instagram profile, showing 470 posts and 5,121 followers"
          captureSize={[646, 206]}
        />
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

function FoodCard({
  result: r,
  onSelect,
  skin,
  capture,
  captureAlt,
  captureSize,
}: {
  result: Result;
  onSelect: (r: Result) => void;
  skin: Skin;
  capture: string;
  captureAlt: string;
  captureSize: [number, number];
}) {
  const card = useRef<HTMLDivElement>(null);
  const fine = useFinePointer();
  const s = SKIN[skin];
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
        "group relative flex min-h-[clamp(28rem,62svh,36rem)] cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border p-[clamp(1.5rem,3vw,2.5rem)] transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)]",
        s.frame,
      )}
    >
      <div aria-hidden className={cn("absolute inset-0", s.wash)} />

      <div className="relative flex items-start justify-between gap-4">
        <Micro className="text-white/60">{r.place}</Micro>
        <span className={cn(NAV_GLASS, "shrink-0 rounded-full px-3.5 py-2")}>
          <Micro className="text-white/75">with FoodBuzz</Micro>
        </span>
      </div>

      <div
        className={cn(
          "relative my-7 w-[min(100%,27rem)] overflow-hidden rounded-[14px] border bg-black/40 transition-transform duration-[700ms] ease-[cubic-bezier(.16,1,.3,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-1",
          s.capture,
        )}
      >
        <Image src={capture} alt={captureAlt} width={captureSize[0]} height={captureSize[1]} className="h-auto w-full" />
      </div>

      <div className="relative">
        <h3 className="font-footer-display text-[clamp(1.6rem,3vw,2.3rem)] font-medium tracking-[-0.03em] text-white">{r.client}</h3>
        <p className={cn("mt-3 bg-gradient-to-b bg-clip-text font-footer-display text-[clamp(3.6rem,9vw,7rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-transparent", s.figure)}>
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
