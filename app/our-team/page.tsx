import type { Metadata } from "next";
import { PageHero } from "@/components/sections/page-hero/page-hero";
import { TeamHeadline } from "@/components/sections/our-team/team-headline";
import { TeamShowcase } from "@/components/sections/team-showcase/team-showcase";
import { SiteFooter } from "@/components/sections/site-footer/site-footer";
import { LightBeams } from "@/components/ui/light-beams";

export const metadata: Metadata = {
  title: "Our Team | TechBuzz",
  description: "Meet the designers, developers and marketers behind TechBuzz, a digital marketing agency in Lahore.",
};

export default function OurTeam() {
  return (
    <main className="bg-[#030712]">
      {/* Beams behind the opening only. The team stage below runs its own
          pinned spotlight and rail, and keeps its plain backdrop. */}
      <div className="relative isolate bg-[#030712]">
        <LightBeams intensity="medium" />
        <PageHero
          className="bg-transparent"
          content={{
            lines: ["The people", "behind the buzz"],
            sub: "Designers, developers and marketers who care about your brand as much as you do.",
          }}
          /* The particle headline is this page's only h1; PageHero's own is
             suppressed rather than nested, and carries its own sr-only text. */
          heading={
            <TeamHeadline
              as="h1"
              srText="The people behind the buzz."
              lines={[
                { text: "The people behind" },
                /* No magnetic override: the 0.6 here out-pulled the headline's own
                   default and was still smearing after it was lowered to 0.3. */
                { text: "the buzz.", color: "#22d8ff" },
              ]}
            />
          }
        />
      </div>
      <TeamShowcase />
      <SiteFooter />
    </main>
  );
}
