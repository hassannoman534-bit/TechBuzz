import { pricingContent } from "@/components/sections/pricing/pricing.config";

export type PlanStep = {
  /** Shown large on the card. */
  index: string;
  title: string;
  line: string;
};

export type PlanDealContent = {
  /** The heading over the empty stage, before the first card rises. */
  heading: string[];
  /** Line and button after the last card lands. */
  closing: string;
  cta: string;
  steps: PlanStep[];
};

/*
  Every line here describes what the configurator above actually does. The
  discount figures are read from pricing.config.ts, not typed in, so the cards
  cannot drift from the prices.
*/
const t1 = Math.round(pricingContent.discount.tier1 * 100);
const t2 = Math.round(pricingContent.discount.tier2 * 100);

export const planDeal: PlanDealContent = {
  heading: ["How a plan", "comes together"],
  closing: "Start with any folder.",
  cta: "Back to the folders",
  steps: [
    {
      index: "01",
      title: "Pick your services",
      line: "Eight folders, one per service. Open any of them to see what it includes.",
    },
    {
      index: "02",
      title: "Choose a package",
      line: "Each service has packages at set prices. Add extras on top if you need them.",
    },
    {
      index: "03",
      title: "Bundle and save",
      line: `Your second service is ${t1}% off. Every service after that is ${t2}% off.`,
    },
    {
      index: "04",
      title: "Send it to us",
      line: "Check the total and send the plan from this page. Anything marked custom is quoted on its own.",
    },
  ],
};
