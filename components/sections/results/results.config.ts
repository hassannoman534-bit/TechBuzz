/**
 * Every result on /results, and the numbers the homepage teaser borrows.
 *
 * Sources, read on 3 Dec 2026:
 *  - Paid media: marketing.thegrowlytics.com/work (Growlytics, our performance marketing company).
 *    Figures there are USD at 27 Oct 2026 rates. "Last 30 days" on that page is frozen here as
 *    "30 days to 27 Oct 2026" so the label does not go stale.
 *  - Food: foodbuzzpk.com (FoodBuzz, our partner), plus the Instagram captures already in
 *    /public/assets/portfolio/case/.
 *
 * Rules:
 *  - `market: null` means the source never said which country. Those accounts stay in the file
 *    and are never shown. Set the market once it is confirmed and they appear.
 *  - `sensitive: true` marks healthcare, legal and matrimony clients. Confirm consent before the
 *    page goes live, or flip HIDE_SENSITIVE to true to drop them in one place.
 *  - Never round a number up or invent a trend. Copy the dashboard figure as it was published.
 */

export const HIDE_SENSITIVE = false;

export type Market = "CA" | "AU" | "UK" | "US" | "AE" | "SA" | "PK";
export type Scope = "international" | "local";
export type Lane = "paid" | "organic";
export type By = "growlytics" | "foodbuzz";
export type Tone = "ion" | "violet" | "aurora" | "gold";

export type Industry =
  | "E-commerce"
  | "Healthcare"
  | "Apps"
  | "Lead generation"
  | "Automotive"
  | "Real estate"
  | "Education"
  | "B2B and services"
  | "Fitness"
  | "Legal"
  | "Food and restaurants";

export type Metric = { value: string; label: string };

export type Result = {
  id: string;
  client: string;
  industry: Industry;
  /** null = country not stated by the source. Hidden until confirmed. */
  market: Market | null;
  /** How the place reads in copy, e.g. "Dubai and Abu Dhabi". */
  place: string;
  lane: Lane;
  channel: string;
  /** A fixed window, never "last 30 days". */
  period: string;
  headline: Metric;
  metrics: Metric[];
  /** What we did, in one or two plain sentences. Facts only. */
  summary: string;
  by: By;
  featured?: boolean;
  sensitive?: boolean;
  /** A case study page that exists today. */
  caseStudy?: string;
  /** Real photography for the poster. Generated art otherwise. */
  photo?: string;
  tone?: Tone;
};

export const MARKETS: Record<Market, { name: string; list: string; short: string; scope: Scope }> = {
  CA: { name: "Canada", list: "Canada", short: "CA", scope: "international" },
  AU: { name: "Australia", list: "Australia", short: "AU", scope: "international" },
  UK: { name: "United Kingdom", list: "United Kingdom", short: "UK", scope: "international" },
  US: { name: "United States", list: "United States", short: "US", scope: "international" },
  AE: { name: "United Arab Emirates", list: "UAE", short: "UAE", scope: "international" },
  SA: { name: "Saudi Arabia", list: "Saudi Arabia", short: "KSA", scope: "international" },
  PK: { name: "Pakistan", list: "Pakistan", short: "PK", scope: "local" },
};

export const BY_LINE: Record<By, string> = {
  growlytics: "Paid media by Growlytics, our performance marketing company",
  foodbuzz: "Delivered with our partner FoodBuzz",
};

const D30 = "30 days to 27 Oct 2026";

export const RESULTS: Result[] = [
  /* ── Food, with FoodBuzz ─────────────────────────────────────────────── */
  {
    id: "sultan-yakhni-pulao",
    client: "Sultan Yakhni Pulao",
    industry: "Food and restaurants",
    market: "PK",
    place: "Sialkot, Daska, Akbarabad and Lahore",
    lane: "organic",
    channel: "Social, local search and ads",
    period: "Public figures, Dec 2026",
    headline: { value: "31.8M", label: "views on one reel" },
    metrics: [
      { value: "4.5", label: "Google rating" },
      { value: "1,455", label: "Google reviews" },
      { value: "795.2K", label: "Instagram interactions, 10 Jun to 30 Aug" },
      { value: "24.3K", label: "profile visits, up 184.2%" },
      { value: "Rs 14.82", label: "per customer conversation on ads" },
    ],
    summary:
      "One dish, five kitchens in four cities. Brand, a website with direct ordering, apps, social, local search and ads.",
    by: "foodbuzz",
    featured: true,
    caseStudy: "/portfolio/sultan-yakhni-pulao",
    tone: "aurora",
  },
  {
    id: "qissah",
    client: "Qissah",
    industry: "Food and restaurants",
    market: "PK",
    place: "Brands Village, Sialkot",
    lane: "organic",
    channel: "Brand, creators and reputation",
    period: "Public figures, Dec 2026",
    headline: { value: "10,825", label: "Google reviews" },
    metrics: [
      { value: "4.7", label: "Google rating" },
      { value: "6.5M", label: "views on the top campaign reel" },
      { value: "5,121", label: "Instagram followers" },
      { value: "470", label: "Instagram posts" },
    ],
    summary:
      "A new premium rooftop in a crowded retail development. A black and gold identity, an opening built on creator partnerships, and reputation managed from day one.",
    by: "foodbuzz",
    featured: true,
    caseStudy: "/portfolio/qissah",
    tone: "gold",
  },

  /* ── Pakistan, paid ──────────────────────────────────────────────────── */
  {
    id: "zarlay-meta",
    client: "Zarlay",
    industry: "E-commerce",
    market: "PK",
    place: "Pakistan",
    lane: "paid",
    channel: "Meta Ads",
    period: D30,
    headline: { value: "5.7x", label: "return on ad spend" },
    metrics: [
      { value: "$7.9K", label: "revenue" },
      { value: "258", label: "purchases" },
      { value: "$1.4K", label: "spend" },
      { value: "32", label: "campaigns" },
    ],
    summary: "Sales campaigns on Facebook and Instagram for a fashion label.",
    by: "growlytics",
    featured: true,
    tone: "violet",
  },
  {
    id: "horrum-pret-meta",
    client: "Horrum Pret",
    industry: "E-commerce",
    market: "PK",
    place: "Pakistan",
    lane: "paid",
    channel: "Meta Ads",
    period: "All time to Oct 2026",
    headline: { value: "2.3x", label: "ROAS this month, up from 1.5x" },
    metrics: [
      { value: "$2.9K", label: "revenue" },
      { value: "164", label: "purchases" },
      { value: "5.29x", label: "best video campaign" },
      { value: "$3.28", label: "per order on that campaign" },
      { value: "1.87M", label: "impressions" },
    ],
    summary: "Sales campaigns for a women's pret label, with video creative doing the heavy lifting.",
    by: "growlytics",
    featured: true,
    tone: "violet",
  },
  {
    id: "horrum-pret-google",
    client: "Horrum Pret",
    industry: "E-commerce",
    market: "PK",
    place: "Pakistan",
    lane: "paid",
    channel: "Google Search, PMax and YouTube",
    period: "8 to 27 Oct 2026, new account",
    headline: { value: "3 weeks", label: "to the first sales" },
    metrics: [
      { value: "4,600", label: "clicks at about $0.03" },
      { value: "57K", label: "impressions" },
      { value: "$194", label: "sales value" },
      { value: "7", label: "Search sales, worth $165" },
    ],
    summary: "A Google account opened from zero across Search, Performance Max and YouTube.",
    by: "growlytics",
    tone: "violet",
  },
  {
    id: "zarlay-google",
    client: "Zarlay",
    industry: "E-commerce",
    market: "PK",
    place: "Pakistan",
    lane: "paid",
    channel: "Google Ads",
    period: "28 Aug to 26 Sep 2026",
    headline: { value: "3.2x", label: "return on ad spend" },
    metrics: [
      { value: "$422", label: "revenue" },
      { value: "11", label: "orders" },
      { value: "$131", label: "spend" },
    ],
    summary: "Google shopping for the same fashion label, run alongside Meta.",
    by: "growlytics",
    tone: "violet",
  },

  /* ── International, Meta ─────────────────────────────────────────────── */
  {
    id: "oztech",
    client: "OzTech Emporium",
    industry: "E-commerce",
    market: "AU",
    place: "Australia",
    lane: "paid",
    channel: "Meta Ads",
    period: D30,
    headline: { value: "36x", label: "return on ad spend" },
    metrics: [
      { value: "$126,925", label: "revenue" },
      { value: "$3,506", label: "spend" },
      { value: "80", label: "purchases" },
      { value: "52x", label: "best campaign, on $1,204" },
    ],
    summary: "Prospecting and remarketing on Facebook and Instagram for a phone and tech retailer.",
    by: "growlytics",
    featured: true,
    tone: "ion",
  },
  {
    id: "cml-meta",
    client: "CML",
    industry: "Healthcare",
    market: "CA",
    place: "Canada",
    lane: "paid",
    channel: "Meta Ads",
    period: "Mar 2023 to Apr 2026",
    headline: { value: "$1.53M", label: "ad spend managed" },
    metrics: [
      { value: "7,842", label: "leads from the top 8 campaigns" },
      { value: "94.3M", label: "impressions" },
      { value: "7.26M", label: "people reached" },
      { value: "1,787", label: "leads at $55.79 from a cost estimator" },
      { value: "96", label: "campaigns over 3 years" },
    ],
    summary: "Lead forms for a group of orthodontic clinics, with a campaign per clinic and a cost estimator retargeting flow.",
    by: "growlytics",
    sensitive: true,
    tone: "ion",
  },
  {
    id: "pure-matrimony",
    client: "Pure Matrimony",
    industry: "Apps",
    market: "UK",
    place: "United Kingdom",
    lane: "paid",
    channel: "Meta Ads",
    period: D30,
    headline: { value: "$2.39", label: "per app install" },
    metrics: [
      { value: "384+", label: "installs" },
      { value: "$3.14", label: "per install, purchaser lookalike" },
      { value: "148K", label: "impressions" },
      { value: "$1,196", label: "spend" },
    ],
    summary: "Install campaigns on iOS and Android in parallel for a matrimony app.",
    by: "growlytics",
    sensitive: true,
    tone: "ion",
  },
  {
    id: "pacific-vinyl",
    client: "Pacific Vinyl",
    industry: "Lead generation",
    market: "AU",
    place: "Australia",
    lane: "paid",
    channel: "Meta Ads",
    period: D30,
    headline: { value: "$10.32", label: "best cost per lead" },
    metrics: [
      { value: "97", label: "leads" },
      { value: "9", label: "messaging conversations" },
      { value: "$11", label: "average cost per lead" },
      { value: "$1,246", label: "spend" },
    ],
    summary: "Instant form campaigns with a creative refresh, for a vinyl flooring business.",
    by: "growlytics",
    tone: "ion",
  },
  {
    id: "supperclub",
    client: "SupperClub",
    industry: "Apps",
    market: "AE",
    place: "UAE and KSA",
    lane: "paid",
    channel: "Meta Ads",
    period: D30,
    headline: { value: "56,488", label: "iOS reach" },
    metrics: [
      { value: "3.97", label: "frequency" },
      { value: "$408", label: "spend" },
      { value: "2", label: "markets, UAE and KSA" },
    ],
    summary: "Installs and sales for a dining and nightlife app. UAE sales relaunched on 25 Oct.",
    by: "growlytics",
    tone: "ion",
  },

  /* ── International, Google ───────────────────────────────────────────── */
  {
    id: "cml-google",
    client: "CML",
    industry: "Healthcare",
    market: "CA",
    place: "Canada",
    lane: "paid",
    channel: "Google Search",
    period: "1 Feb to 14 Apr 2026",
    headline: { value: "12,748", label: "leads in 10 weeks" },
    metrics: [
      { value: "CA$14.73", label: "cost per lead" },
      { value: "21.15%", label: "of visitors became leads" },
      { value: "60,279", label: "clicks" },
    ],
    summary: "Search campaigns feeding a group of orthodontic clinics.",
    by: "growlytics",
    featured: true,
    sensitive: true,
    tone: "ion",
  },
  {
    id: "hornsby",
    client: "Hornsby Beekeeping",
    industry: "E-commerce",
    market: "AU",
    place: "Australia",
    lane: "paid",
    channel: "Google Search and Smart",
    period: D30,
    headline: { value: "38x", label: "return on ad spend" },
    metrics: [
      { value: "$26.4K", label: "conversion value" },
      { value: "$697", label: "spend" },
      { value: "174", label: "conversions" },
    ],
    summary: "Search and Smart campaigns for a beekeeping supplies store.",
    by: "growlytics",
    featured: true,
    tone: "aurora",
  },
  {
    id: "skippers",
    client: "Skippers Pet Products",
    industry: "E-commerce",
    market: "UK",
    place: "United Kingdom",
    lane: "paid",
    channel: "Google Ads",
    period: D30,
    headline: { value: "$69,841", label: "conversion value" },
    metrics: [
      { value: "5.7x", label: "return on ad spend" },
      { value: "1,105", label: "conversions" },
      { value: "$12,307", label: "spend" },
      { value: "811K", label: "impressions" },
    ],
    summary: "Google campaigns for a fish based dog food brand.",
    by: "growlytics",
    featured: true,
    tone: "violet",
  },
  {
    id: "smile-path",
    client: "Smile Path",
    industry: "Healthcare",
    market: "AU",
    place: "Australia",
    lane: "paid",
    channel: "Google Search and Display",
    period: D30,
    headline: { value: "6.3x", label: "return on ad spend" },
    metrics: [
      { value: "789", label: "conversions at $13.04" },
      { value: "$64,518", label: "conversion value" },
      { value: "$10.3K", label: "spend" },
    ],
    summary: "Search and Display for a clear aligner brand.",
    by: "growlytics",
    featured: true,
    tone: "ion",
  },
  {
    id: "motor-guru",
    client: "800 Motor Guru",
    industry: "Automotive",
    market: "AE",
    place: "Dubai and Abu Dhabi",
    lane: "paid",
    channel: "Google Search",
    period: "21 Oct to 19 Nov 2025",
    headline: { value: "2,600+", label: "conversions in 37 days" },
    metrics: [
      { value: "$10.68", label: "cost per conversion" },
      { value: "$28", label: "lower cost per conversion than the month before" },
      { value: "5,310", label: "clicks" },
    ],
    summary: "Search for a car battery and repair service across two emirates.",
    by: "growlytics",
    featured: true,
    tone: "violet",
  },
  {
    id: "natures-willow",
    client: "Nature's Willow",
    industry: "E-commerce",
    market: "US",
    place: "United States",
    lane: "paid",
    channel: "Google Ads",
    period: D30,
    headline: { value: "9.9x", label: "return on ad spend" },
    metrics: [
      { value: "$5,952", label: "revenue" },
      { value: "153", label: "orders at $3.94" },
      { value: "$601", label: "spend" },
    ],
    summary: "Google campaigns for a natural pain and itch relief brand.",
    by: "growlytics",
    featured: true,
    tone: "aurora",
  },
  {
    id: "scavo",
    client: "SCAVO",
    industry: "Real estate",
    market: "SA",
    place: "KSA and UAE",
    lane: "paid",
    channel: "Google Search, in Arabic",
    period: "5 Oct to 3 Nov 2025",
    headline: { value: "237", label: "conversions at $10.27" },
    metrics: [
      { value: "10.67%", label: "interaction rate" },
      { value: "2,860", label: "clicks" },
      { value: "81.7%", label: "optimisation score" },
    ],
    summary: "Arabic language Search for an interior design and fit out studio.",
    by: "growlytics",
    featured: true,
    tone: "violet",
  },
  {
    id: "jax-n-daisy",
    client: "Jax N Daisy",
    industry: "E-commerce",
    market: "US",
    place: "United States",
    lane: "paid",
    channel: "Google Ads",
    period: D30,
    headline: { value: "5.7x", label: "return on ad spend" },
    metrics: [
      { value: "$6,380", label: "revenue" },
      { value: "123", label: "orders" },
      { value: "$1,125", label: "spend" },
    ],
    summary: "Google campaigns for a dog shampoo and lotion brand.",
    by: "growlytics",
    tone: "aurora",
  },
  {
    id: "thirsty-towels-google",
    client: "Thirsty Towels",
    industry: "E-commerce",
    market: "US",
    place: "United States",
    lane: "paid",
    channel: "Google Performance Max",
    period: D30,
    headline: { value: "+54%", label: "revenue, ROAS up from 1.35x to 2.18x" },
    metrics: [
      { value: "$6,405", label: "revenue" },
      { value: "51", label: "conversions" },
      { value: "$2,937", label: "spend" },
    ],
    summary: "Performance Max for a Turkish towel and bathrobe store.",
    by: "growlytics",
    tone: "aurora",
  },
  {
    id: "babymore",
    client: "Babymore",
    industry: "E-commerce",
    market: "UK",
    place: "United Kingdom",
    lane: "paid",
    channel: "Google Ads",
    period: D30,
    headline: { value: "3.4x", label: "return on ad spend" },
    metrics: [
      { value: "$9,586", label: "revenue, up 20%" },
      { value: "32", label: "orders" },
      { value: "$2,814", label: "spend" },
    ],
    summary: "Google campaigns for a nursery furniture brand.",
    by: "growlytics",
    tone: "violet",
  },
  {
    id: "atlantic-naturals",
    client: "Atlantic Naturals",
    industry: "E-commerce",
    market: "US",
    place: "United States",
    lane: "paid",
    channel: "Google Ads",
    period: D30,
    headline: { value: "3.0x", label: "return on ad spend" },
    metrics: [
      { value: "$939", label: "revenue" },
      { value: "23", label: "orders at $13.46" },
      { value: "$309", label: "spend" },
    ],
    summary: "Google campaigns for an Irish sea moss supplement brand.",
    by: "growlytics",
    tone: "aurora",
  },
  {
    id: "sunvit",
    client: "Sunvit-D3",
    industry: "E-commerce",
    market: "UK",
    place: "United Kingdom",
    lane: "paid",
    channel: "Google Ads",
    period: D30,
    headline: { value: "116", label: "conversions, up 30%" },
    metrics: [
      { value: "$38.55", label: "per conversion" },
      { value: "428K", label: "impressions" },
      { value: "$4,483", label: "spend" },
    ],
    summary: "Google campaigns for a vitamin D3 brand.",
    by: "growlytics",
    tone: "violet",
  },
  {
    id: "sfmart",
    client: "SFMart",
    industry: "E-commerce",
    market: "US",
    place: "United States",
    lane: "paid",
    channel: "Google Ads",
    period: D30,
    headline: { value: "+26%", label: "conversions and clicks" },
    metrics: [
      { value: "45", label: "conversions" },
      { value: "1,659", label: "clicks" },
      { value: "179K", label: "impressions" },
    ],
    summary: "Google campaigns for an organic tea and grocery store.",
    by: "growlytics",
    tone: "aurora",
  },
  {
    id: "konga",
    client: "Konga Fitness",
    industry: "Fitness",
    market: "CA",
    place: "Canada",
    lane: "paid",
    channel: "Google Search",
    period: D30,
    headline: { value: "29", label: "leads at $22" },
    metrics: [
      { value: "$0.29", label: "cost per click" },
      { value: "3.9%", label: "click through rate" },
      { value: "2,199", label: "clicks" },
      { value: "$640", label: "spend" },
    ],
    summary: "Lead Search for a fitness and martial arts gym.",
    by: "growlytics",
    tone: "ion",
  },
  {
    id: "self-store",
    client: "Self Store",
    industry: "B2B and services",
    market: "AE",
    place: "UAE",
    lane: "paid",
    channel: "Google Search, target CPA",
    period: "21 Oct to 19 Nov 2025",
    headline: { value: "32.76%", label: "conversion rate" },
    metrics: [
      { value: "97", label: "conversions at $13.31" },
      { value: "12.41%", label: "click through rate" },
    ],
    summary: "Target CPA Search for a self storage company.",
    by: "growlytics",
    tone: "violet",
  },
  {
    id: "ventures-onsite",
    client: "Ventures Onsite",
    industry: "B2B and services",
    market: "AE",
    place: "UAE and KSA",
    lane: "paid",
    channel: "Google Search, Display and PMax",
    period: "21 Oct to 19 Nov 2025",
    headline: { value: "190+", label: "conversions" },
    metrics: [
      { value: "3,800", label: "clicks" },
      { value: "10.54%", label: "UAE interaction rate" },
      { value: "$1.36", label: "KSA cost per click" },
    ],
    summary: "Search, Display and Performance Max for a construction data company.",
    by: "growlytics",
    tone: "violet",
  },
  {
    id: "high-hopes",
    client: "High Hopes Dubai",
    industry: "Healthcare",
    market: "AE",
    place: "Dubai",
    lane: "paid",
    channel: "Google Search",
    period: "21 Oct to 19 Nov 2025",
    headline: { value: "88", label: "conversions at about $12" },
    metrics: [
      { value: "$1,031", label: "spend" },
      { value: "5.48%", label: "interaction rate" },
    ],
    summary: "Search for a therapy and training centre.",
    by: "growlytics",
    sensitive: true,
    tone: "violet",
  },
  {
    id: "team-visual",
    client: "Team Visual Solution",
    industry: "B2B and services",
    market: "AE",
    place: "UAE and KSA",
    lane: "paid",
    channel: "Google Search",
    period: "21 Oct to 19 Nov 2025",
    headline: { value: "80+", label: "conversions" },
    metrics: [
      { value: "14.09%", label: "KSA interaction rate" },
      { value: "9.81%", label: "UAE interaction rate" },
    ],
    summary: "Search for a signage and printing company in two countries.",
    by: "growlytics",
    tone: "violet",
  },
  {
    id: "airport-taxi",
    client: "Airport Taxi Cheltenham",
    industry: "B2B and services",
    market: "UK",
    place: "United Kingdom",
    lane: "paid",
    channel: "Google Search, local",
    period: D30,
    headline: { value: "18,070", label: "local impressions" },
    metrics: [{ value: "$1,168", label: "spend" }],
    summary: "Local Search for an airport transfer service.",
    by: "growlytics",
    tone: "violet",
  },

  /* ── Country not stated by the source. Hidden until confirmed. ───────── */
  {
    id: "belhasa", client: "Belhasa Car Rental", industry: "Automotive", market: null, place: "", lane: "paid",
    channel: "Google Search and Display", period: "5 Oct to 3 Nov 2025",
    headline: { value: "6,550", label: "conversions at $0.51" },
    metrics: [{ value: "11,100", label: "clicks" }, { value: "+1,950", label: "conversions on the month before" }, { value: "59%", label: "click to conversion" }],
    summary: "Search and Display for a car rental company.", by: "growlytics",
  },
  {
    id: "eco-drive", client: "Eco Drive", industry: "Automotive", market: null, place: "", lane: "paid",
    channel: "Google Ads, 13 campaigns", period: "5 Oct to 3 Nov 2025",
    headline: { value: "8,610", label: "conversions at $5.49" },
    metrics: [{ value: "72,200", label: "clicks" }, { value: "$47.4K", label: "monthly spend" }],
    summary: "Thirteen campaigns for an electric vehicle services brand.", by: "growlytics",
  },
  {
    id: "tomorrow-world", client: "Tomorrow World Real Estate", industry: "Real estate", market: null, place: "", lane: "paid",
    channel: "Google Search and PMax", period: "21 Oct to 19 Nov 2025",
    headline: { value: "871+", label: "conversions at about $4.63" },
    metrics: [{ value: "$0.07", label: "PMax cost per click" }, { value: "23.78%", label: "off plan interaction rate" }, { value: "$4,116", label: "spend" }],
    summary: "Search and Performance Max for an off plan real estate agency.", by: "growlytics",
  },
  {
    id: "al-taresh-aqari", client: "Al Taresh Alameen Al Aqari", industry: "Real estate", market: null, place: "", lane: "paid",
    channel: "Google Search and PMax", period: "21 Oct to 19 Nov 2025",
    headline: { value: "972", label: "conversions at $1.50" },
    metrics: [{ value: "$0.05", label: "PMax cost per click" }, { value: "148,740", label: "impressions" }, { value: "$1,456", label: "spend" }],
    summary: "Search and Performance Max for a real estate company.", by: "growlytics",
  },
  {
    id: "malaak-me", client: "Malaak Me", industry: "B2B and services", market: null, place: "", lane: "paid",
    channel: "Google Search", period: "Oct to Nov 2025",
    headline: { value: "1,670", label: "conversions at $4.13" },
    metrics: [{ value: "3,510", label: "clicks" }, { value: "20%", label: "elderly care interaction rate" }],
    summary: "Search for a nanny and elderly care agency.", by: "growlytics",
  },
  {
    id: "dr-tazyeen", client: "Dr Tazyeen", industry: "Healthcare", market: null, place: "", lane: "paid",
    channel: "Google Search", period: "1 Sep to 31 Oct 2025",
    headline: { value: "194", label: "conversions at $9.94" },
    metrics: [{ value: "29", label: "calls" }, { value: "44", label: "WhatsApp clicks" }, { value: "23.16%", label: "interaction rate" }],
    summary: "Search for an obstetrics and gynaecology practice.", by: "growlytics", sensitive: true,
  },
  {
    id: "almazmy", client: "Almazmy Law", industry: "Legal", market: null, place: "", lane: "paid",
    channel: "Google Search", period: "35 days to 19 Nov 2025",
    headline: { value: "340", label: "conversions, up 291 on the month" },
    metrics: [{ value: "$20.62", label: "per conversion" }, { value: "3,040", label: "clicks" }],
    summary: "Search for a commercial law firm.", by: "growlytics", sensitive: true,
  },
  {
    id: "lotus", client: "LOTUS Educational Institute", industry: "Education", market: null, place: "", lane: "paid",
    channel: "Google Search", period: "21 Oct to 19 Nov 2025",
    headline: { value: "239", label: "conversions" },
    metrics: [{ value: "$0.93", label: "cost per click" }, { value: "12.65%", label: "interaction rate" }],
    summary: "Search for a professional training institute.", by: "growlytics",
  },
  {
    id: "ladybird", client: "Ladybird Nursery", industry: "Education", market: null, place: "", lane: "paid",
    channel: "Google Search and PMax", period: "21 Oct to 19 Nov 2025",
    headline: { value: "109", label: "conversions, up 44 on the month" },
    metrics: [{ value: "$0.36", label: "PMax cost per click" }, { value: "72,733", label: "impressions" }],
    summary: "Search and Performance Max for an early years nursery.", by: "growlytics",
  },
  {
    id: "havelock", client: "Havelock One", industry: "B2B and services", market: null, place: "", lane: "paid",
    channel: "Google Search", period: "Sep 2025",
    headline: { value: "165", label: "B2B leads at $19.99" },
    metrics: [{ value: "$1.12", label: "KSA cost per click" }, { value: "2,760", label: "clicks" }],
    summary: "Search for an interior fit out contractor.", by: "growlytics",
  },
  {
    id: "dr-maya", client: "Dr Maya Dental", industry: "Healthcare", market: null, place: "", lane: "paid",
    channel: "Google Search", period: "21 Oct to 19 Nov 2025",
    headline: { value: "102", label: "conversions at $59" },
    metrics: [{ value: "5,091", label: "parents reached for paediatrics" }, { value: "$6,018", label: "spend" }],
    summary: "Search for a dental centre.", by: "growlytics", sensitive: true,
  },
  {
    id: "kk-media", client: "K&K Media", industry: "E-commerce", market: null, place: "", lane: "paid",
    channel: "Meta Advantage+", period: "30 days to 27 Oct 2026",
    headline: { value: "1,053", label: "purchases" },
    metrics: [{ value: "267", label: "new customers" }, { value: "$7.15", label: "best cost per new customer" }],
    summary: "Advantage+ sales and creative testing for a multi brand store.", by: "growlytics",
  },
];

/* ── Selectors ─────────────────────────────────────────────────────────── */

/** Everything a visitor may see: market confirmed, consent rule applied. */
export const VISIBLE_RESULTS: Result[] = RESULTS.filter(
  (r) => r.market !== null && !(HIDE_SENSITIVE && r.sensitive),
);

export function scopeOf(r: Result): Scope {
  return r.market ? MARKETS[r.market].scope : "international";
}

export function resultsFor(scope: Scope): Result[] {
  return VISIBLE_RESULTS.filter((r) => scopeOf(r) === scope);
}

export function featuredFor(scope: Scope): Result[] {
  return resultsFor(scope).filter((r) => r.featured);
}

export function marketsFor(scope: Scope): { market: Market; count: number; top: Result }[] {
  const list = resultsFor(scope);
  return (Object.keys(MARKETS) as Market[])
    .filter((m) => MARKETS[m].scope === scope)
    .map((m) => {
      const rs = list.filter((r) => r.market === m);
      return { market: m, count: rs.length, top: rs.find((r) => r.featured) ?? rs[0] };
    })
    .filter((x) => x.count > 0 && x.top !== undefined);
}

/* ── The two Peak Chart cards per scope ────────────────────────────────── *
 * Each line is a real series: one point per named account, never a made up
 * trend. The hover readout shows the account name, so the order is free; it
 * is chosen only so the peak sits inside the card.
 */
export type PeakSeries = {
  title: string;
  caption: string;
  updated: string;
  value: number;
  suffix: string;
  decimals: number;
  data: number[];
  labels: string[];
  accent: string;
};

export const PEAKS: Record<Scope, [PeakSeries, PeakSeries]> = {
  international: [
    {
      title: "Return on ad spend",
      caption: "Peak: Hornsby Beekeeping, Google, Australia",
      updated: "Nine accounts, 2025 to 2026",
      value: 38,
      suffix: "x",
      decimals: 0,
      data: [2.18, 3.0, 3.4, 5.7, 6.3, 38, 36, 9.9, 5.7],
      labels: ["Thirsty Towels", "Atlantic Naturals", "Babymore", "Skippers", "Smile Path", "Hornsby Beekeeping", "OzTech Emporium", "Nature's Willow", "Jax N Daisy"],
      accent: "#4f8ef7",
    },
    {
      title: "Leads and conversions",
      caption: "Peak: CML, Google Search, Canada, 10 weeks",
      updated: "Eight accounts, 2025 to 2026",
      value: 12.7,
      suffix: "k",
      decimals: 1,
      data: [29, 97, 88, 237, 12748, 2600, 789, 97],
      labels: ["Konga Fitness", "Pacific Vinyl", "High Hopes Dubai", "SCAVO", "CML", "800 Motor Guru", "Smile Path", "Self Store"],
      accent: "#2cf5b0",
    },
  ],
  local: [
    {
      title: "Return on ad spend",
      caption: "Peak: Zarlay, Meta Ads, Pakistan",
      updated: "Five campaigns, 2026",
      value: 5.7,
      suffix: "x",
      decimals: 1,
      data: [1.5, 3.2, 5.7, 5.29, 2.3],
      labels: ["Horrum Pret, all time", "Zarlay, Google", "Zarlay, Meta", "Horrum Pret, best video", "Horrum Pret, this month"],
      accent: "#7b61ff",
    },
    {
      title: "Views on a single reel",
      caption: "Peak: Sultan Yakhni Pulao, with FoodBuzz",
      updated: "Two restaurants, public counts",
      value: 31.8,
      suffix: "M",
      decimals: 1,
      data: [6.5, 31.8],
      labels: ["Qissah", "Sultan Yakhni Pulao"],
      accent: "#2cf5b0",
    },
  ],
};

/** Four figures for the homepage strip. Each one is a named, published result. */
export const TEASER: { value: string; label: string; who: string }[] = [
  { value: "38x", label: "return on ad spend", who: "Hornsby Beekeeping, Australia" },
  { value: "12,748", label: "leads in 10 weeks", who: "CML, Canada" },
  { value: "$126,925", label: "revenue from $3,506 in ads", who: "OzTech Emporium, Australia" },
  { value: "10,825", label: "Google reviews", who: "Qissah, Sialkot, with FoodBuzz" },
];

/** Brand names Growlytics lists as grown, for the marquee. Names only, no numbers on the source. */
export const BRANDS_GROWN: string[] = [
  "Lune Active", "Sinbono", "Maryum N Maria", "Hoppa Foods", "Vanar", "Virtua", "Nitro League",
  "Healthi", "AlignerCo", "Gravity Force Gym", "Anata Digital", "Prismteck", "Polar Strategy",
  "Lahore Sky", "Bahria Sky", "Qalandar City",
];
