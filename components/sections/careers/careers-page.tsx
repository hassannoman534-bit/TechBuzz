import { PageHero } from "@/components/sections/page-hero/page-hero";
import { LightBeams } from "@/components/ui/light-beams";
import { OpenRoles } from "./open-roles";
import { CareersGrowth } from "./careers-growth";
import { CareersCulture } from "./careers-culture";
import { careersContent, type CareersContent } from "./careers.config";

type CareersPageProps = { content?: CareersContent };

/** Careers page body: hero, open roles (hover list), growth and perks, culture values. */
export function CareersPage({ content = careersContent }: CareersPageProps) {
  return (
    <>
      {/* Opaque: keeps the fixed atmosphere covered, as the sections did. */}
      <div className="relative isolate bg-[#030712]">
        <LightBeams intensity="medium" />
        <PageHero content={content.hero} className="bg-transparent" />
        <OpenRoles content={content.roles} className="bg-transparent" />
      </div>
      <CareersGrowth content={content.growth} />
      <CareersCulture content={content.culture} />
    </>
  );
}
