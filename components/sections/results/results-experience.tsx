"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BRANDS_GROWN,
  VISIBLE_RESULTS,
  featuredFor,
  marketsFor,
  resultsFor,
  type Market,
  type Result,
  type Scope,
} from "./results.config";
import { ResultsArc } from "./results-arc";
import { ResultsCta } from "./results-cta";
import { ResultsDock } from "./results-dock";
import { ResultsDrawer } from "./results-drawer";
import { ResultsFood } from "./results-food";
import { ResultsHero } from "./results-hero";
import { ResultsLedger } from "./results-ledger";
import { ResultsMarkets } from "./results-markets";
import { ResultsMarquee } from "./results-marquee";

const SULTAN = VISIBLE_RESULTS.find((r) => r.id === "sultan-yakhni-pulao")!;
const QISSAH = VISIBLE_RESULTS.find((r) => r.id === "qissah")!;
const NAMES = [...new Set([...VISIBLE_RESULTS.map((r) => r.client), ...BRANDS_GROWN])];

/**
 * /results. One state for the market (International or Local) drives every section: the chart
 * lines, the gallery, the market list, the ledger and the dock count. `?m=local` opens on Local,
 * which is how the homepage strip and case studies can link straight to Pakistan.
 */
export function ResultsExperience() {
  const [scope, setScope] = useState<Scope>("international");
  const [market, setMarket] = useState<Market | null>(null);
  const [open, setOpen] = useState<Result | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("m") !== "local") return;
    const id = requestAnimationFrame(() => setScope("local"));
    return () => cancelAnimationFrame(id);
  }, []);

  const pick = useCallback((s: Scope) => {
    setScope(s);
    setMarket(null);
    const url = new URL(window.location.href);
    if (s === "local") url.searchParams.set("m", "local");
    else url.searchParams.delete("m");
    window.history.replaceState(null, "", url);
  }, []);

  const all = useMemo(() => resultsFor(scope), [scope]);
  const featured = useMemo(() => featuredFor(scope), [scope]);
  const markets = useMemo(() => marketsFor(scope), [scope]);

  const stats = useMemo(() => {
    if (scope === "local") {
      return [
        { value: String(all.filter((r) => r.lane === "paid").length), label: "paid accounts" },
        { value: "2", label: "restaurants with FoodBuzz" },
        { value: "38.3M", label: "views on two reels" },
      ];
    }
    return [
      { value: String(all.length), label: "accounts on show" },
      { value: String(markets.length), label: "markets" },
      { value: "38x", label: "top return on ad spend" },
    ];
  }, [scope, all, markets]);

  const drawerList = open && featured.some((r) => r.id === open.id) ? featured : all;
  const step = useCallback(
    (dir: 1 | -1) => {
      setOpen((cur) => {
        if (!cur) return cur;
        const list = featured.some((r) => r.id === cur.id) ? featured : all;
        const i = list.findIndex((r) => r.id === cur.id);
        return list[(i + dir + list.length) % list.length];
      });
    },
    [featured, all],
  );
  const close = useCallback(() => setOpen(null), []);

  const marketLabel = scope === "local" ? "Pakistan" : `${markets.length} markets`;

  return (
    <div className="relative">
      <ResultsHero scope={scope} onScope={pick} stats={stats} />
      <ResultsMarquee names={NAMES} />
      <ResultsArc scope={scope} items={featured} onSelect={setOpen} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={scope}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.5 } }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          {scope === "international" ? (
            <>
              <ResultsMarkets rows={markets} onPick={setMarket} />
              <ResultsLedger scope={scope} results={all} market={market} onClearMarket={() => setMarket(null)} onSelect={setOpen} />
              <ResultsFood sultan={SULTAN} qissah={QISSAH} onSelect={setOpen} />
            </>
          ) : (
            <>
              <ResultsFood sultan={SULTAN} qissah={QISSAH} onSelect={setOpen} />
              <ResultsLedger scope={scope} results={all} market={null} onClearMarket={() => setMarket(null)} onSelect={setOpen} />
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <ResultsCta />
      <ResultsDock scope={scope} onScope={pick} count={all.length} markets={marketLabel} />
      <ResultsDrawer result={open} list={drawerList} onClose={close} onStep={step} />
    </div>
  );
}

