"use client";

import { ArrowRight } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";
import { BY_LINE } from "./results.config";
import { GlowingText } from "@/components/ui/glowing-text";

/** Closing call to action and the method note. `data-results-end` tells the dock to step aside. */
export function ResultsCta() {
  return (
    <section data-results-end className="relative mx-auto max-w-[1440px] px-[clamp(1.25rem,5vw,4rem)] py-[clamp(6rem,16vh,11rem)] text-center">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(45%_50%_at_50%_55%,rgb(34_216_255/0.08),transparent_70%)]" />
      <GlowingText lines={["Want numbers", "like these?"]} className="mx-auto text-[clamp(2.8rem,7.5vw,7rem)] text-white" />
      <p className="mx-auto mt-7 max-w-[42ch] font-footer-text text-[1.05rem] leading-[1.55] text-white/60">
        Start with a free audit. We look at your ads, your pages and your numbers, and tell you what we would change first.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <GlassButton href="/contact" variant="glow" size="lg" glowColor="cyan" trailingIcon={<ArrowRight size={18} />}>
          Book a free audit
        </GlassButton>
        <GlassButton href="/portfolio" variant="outline" size="lg">
          See the work
        </GlassButton>
      </div>
      <p className="mx-auto mt-16 max-w-[70ch] font-footer-text text-[0.78rem] leading-[1.6] text-white/35">
        Figures are copied from the ad platforms and public profiles they were earned on. Paid media is in US dollars at
        27 October 2026 rates. {BY_LINE.growlytics}. Food and restaurant work was delivered with our partner FoodBuzz.
      </p>
    </section>
  );
}
