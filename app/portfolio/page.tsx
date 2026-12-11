import type { Metadata } from "next";
import { PortfolioHero } from "@/components/sections/portfolio-hero/portfolio-hero";
import { WorkList } from "@/components/sections/work-list/work-list";
import { FolioShowcase } from "@/components/sections/folio-showcase/folio-showcase";
import { PortfolioRibbon } from "@/components/sections/portfolio-ribbon/portfolio-ribbon";
import { ClientGlassWall } from "@/components/sections/client-glass-wall/client-glass-wall";
import { ClientWall } from "@/components/sections/client-wall/client-wall";
import { SiteFooter } from "@/components/sections/site-footer/site-footer";
import { LightBeams } from "@/components/ui/light-beams";

export const metadata: Metadata = {
  title: "Portfolio | TechBuzz",
  description: "Selected brand, social, web and app work by TechBuzz, a digital agency in Lahore.",
};

export default function PortfolioPage() {
  return (
    <main className="bg-[#030712]">
      {/* Beams behind the opening. Not behind the ribbon: its pinned stage
          already composites 64 moving 3D layers, and keeps its own backdrop. */}
      <div className="relative isolate bg-[#030712]">
        <LightBeams intensity="medium" />
        <PortfolioHero className="bg-transparent" />
      </div>
      <PortfolioRibbon />
      {/* Straight after the ribbon lets go: the wall rises in as it reaches the screen. */}
      <ClientGlassWall />
      <div className="relative isolate bg-[#030712]">
        <LightBeams intensity="subtle" />
        <WorkList hideHeading className="bg-transparent" />
      </div>
      <FolioShowcase />
      <ClientWall />
      <SiteFooter />
    </main>
  );
}
