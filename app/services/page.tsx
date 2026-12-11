import type { Metadata } from "next";
import { PageHero } from "@/components/sections/page-hero/page-hero";
import { ReviewsRail } from "@/components/sections/reviews-rail/reviews-rail";
import { ServicesShowcase } from "@/components/sections/services-showcase/services-showcase";
import { showcaseContent } from "@/components/sections/services-showcase/services-showcase.config";
import { SiteFooter } from "@/components/sections/site-footer/site-footer";
import { LightBeams } from "@/components/ui/light-beams";

export const metadata: Metadata = {
  title: "Services | TechBuzz",
  description:
    "Social media, paid ads, content production, branding, AI content, SEO, web development and YouTube by TechBuzz, a digital marketing agency in Lahore.",
};

export default function ServicesPage() {
  return (
    <main className="bg-[#030712]">
      {/* One beam field under the hero and the whole grid, pinned per
          viewport, so the page has light behind it from the first screen to
          the last card. Both sections go transparent to let it through. */}
      {/* Opaque, like the sections it replaces as the backdrop. The beams sit
          inside it at z -10, above this colour, so they still show; the fixed
          atmosphere layer behind the page stays covered. Transparent here, it
          was drawn under every scroll frame and cost about 11ms of scroll p95
          on /services in the sandbox. */}
      <div className="relative isolate bg-[#030712]">
        <LightBeams intensity="medium" />
        <PageHero content={showcaseContent.hero} className="bg-transparent" />
        <ServicesShowcase className="bg-transparent pt-0" />
      </div>
      <ReviewsRail />
      <SiteFooter />
    </main>
  );
}
