import { VISIBLE_RESULTS, type Result } from "./results.config";

/**
 * The series the detail card plots: every account we run that is measured the same way as the one
 * being opened, lowest to highest, with the opened account marked.
 *
 * Nothing here is modelled or interpolated. Each point is one published figure, read back out of
 * `results.config.ts`, and the figure the card prints is that account's own string, not a number we
 * reformatted. A measure with fewer than four accounts gets no chart at all, because three points
 * drawn as a curve would imply a trend that the data does not contain.
 */

export type Measure = "roas" | "count" | "cost" | "money" | "pct" | "reviews" | "views" | "reach" | "impressions" | "other";

const MEASURE_TITLE: Record<Measure, string> = {
  roas: "Return on ad spend",
  count: "Leads and conversions",
  cost: "Cost per result",
  money: "Revenue and value",
  pct: "Change over the period",
  reviews: "Google reviews",
  views: "Views on one reel",
  reach: "People reached",
  impressions: "Impressions",
  other: "",
};

const MIN_POINTS = 4;
/** How many accounts the card plots: the marked one and its nearest neighbours by value. */
const WINDOW = 7;

/** The figure as a number, or null when the headline is not a plain figure (for example "3 weeks"). */
function toNumber(value: string): number | null {
  const m = /^(?:[A-Z]{0,2}\$|Rs\s?|[+-])?\s*([\d,]+(?:\.\d+)?)\s*([KM])?\s*(x|%)?\+?$/.exec(value.trim());
  if (!m) return null;
  const n = Number.parseFloat(m[1].replace(/,/g, ""));
  if (!Number.isFinite(n)) return null;
  return n * (m[2] === "M" ? 1e6 : m[2] === "K" ? 1e3 : 1);
}

function measureOf(r: Result): Measure {
  const v = r.headline.value.trim();
  const l = r.headline.label.toLowerCase();
  if (toNumber(v) === null) return "other";
  if (/x$/.test(v)) return "roas";
  if (/%$/.test(v)) return "pct";
  if (l.includes("review")) return "reviews";
  if (l.includes("view")) return "views";
  if (l.includes("reach")) return "reach";
  if (l.includes("impression")) return "impressions";
  if (/per\b|cost/.test(l)) return "cost";
  if (/^(?:[A-Z]{0,2}\$|Rs)/.test(v)) return "money";
  return "count";
}

export type PeerSeries = {
  title: string;
  /** How many accounts are plotted, for the caption. */
  shown: number;
  /** What the curve is drawn from: the values compressed so the smallest account is still visible. */
  data: number[];
  /** The true values behind those points, for the change the card states. */
  real: number[];
  /** Each point's published figure and the account it belongs to, in the same order. */
  points: { text: string; client: string }[];
  /** Where the opened result sits in the series. */
  index: number;
};

/** The peer series for a result, or null when there are too few accounts to draw one. */
export function peerSeries(target: Result): PeerSeries | null {
  const measure = measureOf(target);
  if (measure === "other") return null;
  const rows = VISIBLE_RESULTS.map((r) => ({ r, n: toNumber(r.headline.value), m: measureOf(r) }))
    .filter((x): x is { r: Result; n: number; m: Measure } => x.n !== null && x.m === measure)
    .sort((a, b) => a.n - b.n);
  if (rows.length < MIN_POINTS) return null;
  const at = rows.findIndex((x) => x.r.id === target.id);
  if (at < 0) return null;
  // A window around the marked account rather than the whole list. Our figures on one measure can
  // span two orders of magnitude, and plotting all of them squashes every account but the biggest
  // onto the floor of the card. The neighbours are still real accounts, and the caption says so.
  let from = Math.max(0, at - Math.floor(WINDOW / 2));
  const to = Math.min(rows.length, from + WINDOW);
  from = Math.max(0, to - WINDOW);
  const win = rows.slice(from, to);
  // Our figures on one measure run from 29 leads to 12,748. Drawn straight, every account but the
  // largest flattens onto the floor of the card, so the curve is drawn from log values. Nothing the
  // card prints is derived from them: the figures are the published strings and the change in the
  // chip comes from `real`.
  const real = win.map((x) => x.n);
  return {
    title: MEASURE_TITLE[measure],
    shown: win.length,
    real,
    data: real.map((n) => Math.log10(Math.max(n, 0.01))),
    points: win.map((x) => ({ text: x.r.headline.value, client: x.r.client })),
    index: at - from,
  };
}
