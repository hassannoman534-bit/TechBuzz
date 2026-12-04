import type { Metadata } from "next";
import { ResultsExperience } from "@/components/sections/results/results-experience";
import { SiteFooter } from "@/components/sections/site-footer/site-footer";

export const metadata: Metadata = {
  title: "Results | TechBuzz",
  description:
    "Paid media results across Canada, Australia, the UK, the US, the UAE, Saudi Arabia and Pakistan, and restaurants grown with our partner FoodBuzz.",
};

export default function ResultsPage() {
  return (
    /* a <div>, not a <main>: the root layout already renders one around every page */
    <div className="bg-[#030712]">
      <ResultsExperience />
      <SiteFooter />
    </div>
  );
}
