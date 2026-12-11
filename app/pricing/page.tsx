import type { Metadata } from "next";
import { PricingConfigurator } from "@/components/sections/pricing/pricing-configurator";
import { PlanDeal } from "@/components/sections/plan-deal/plan-deal";
import { SiteFooter } from "@/components/sections/site-footer/site-footer";
import { LightBeams } from "@/components/ui/light-beams";

export const metadata: Metadata = {
  title: "Pricing | TechBuzz",
  description:
    "Digital marketing pricing packages: social media, paid ads, content production, branding, AI content, SEO, web development and YouTube. Bundle services and save up to 50%.",
};

export default function PricingPage() {
  return (
    <main className="bg-[#030712]">
      {/* Beams behind the configurator only, and still: the eight folders are
          backdrop-filter glass, which recomputes its blur whenever what is
          under it changes. Moving beams there measured 66.7ms idle frames
          against 16.7 without. The plan deal below keeps its own backdrop: it
          is a sticky stage with overflow hidden. */}
      <div className="relative isolate bg-[#030712]">
        <LightBeams intensity="medium" still />
        <PricingConfigurator className="bg-transparent" />
      </div>
      <PlanDeal />
      <SiteFooter />
    </main>
  );
}
