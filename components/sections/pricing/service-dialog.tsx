"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useScrollLock } from "@/hooks/useScrollLock";
import { AddonRow } from "./addon-row";
import { AnimatedNumber } from "./animated-number";
import { LiquidButton } from "@/components/ui/liquid-button";
import { PackageCard, type PackageBasis } from "./package-card";
import { addonKey, discountForIndex, money, slotKey, type CartSummary, type PricingAction, type PricingState } from "./pricing-logic";
import { SERVICE_ICONS } from "./service-nav";
import type { PricingContent, PricingPackage } from "./pricing.config";

/**
 * What a package adds over the one it builds on, read from the data: a
 * package whose features start "All in X +" gets X's name, and only the
 * lines X does not already have. Nothing is written by hand here.
 */
function basisFor(pkgs: PricingPackage[], index: number): PackageBasis | null {
  const pkg = pkgs[index];
  const m = pkg.feats[0]?.match(/^All in (.+?)\s*\+$/);
  if (!m) return null;
  const base = pkgs.find((p) => p.name === m[1]);
  if (!base) return null;
  const have = new Set(base.feats);
  const plus = pkg.feats.slice(1).filter((f) => !have.has(f));
  return { name: base.name, plus: plus.length ? plus : pkg.feats.slice(1) };
}

type ServiceDialogProps = {
  content: PricingContent;
  state: PricingState;
  cart: CartSummary;
  dispatch: (a: PricingAction) => void;
  /** Open service index, or null */
  service: number | null;
  onClose: () => void;
  onReview: () => void;
};

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * One service, opened from its folder: tabs (YouTube), package cards, optional add-ons and a live total.
 * Desktop: a centred glass panel. Phones: a full height sheet. Esc closes; page scroll pauses while open.
 */
const noopSubscribe = (): (() => void) => () => {};

export function ServiceDialog({ content, state, cart, dispatch, service, onClose, onReview }: ServiceDialogProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // True on the client only, without a set-state-in-effect round trip.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [sub, setSub] = useState(0);
  const [lastService, setLastService] = useState(service);
  const open = service !== null;

  // Back to the first tab whenever a different service opens.
  if (lastService !== service) {
    setLastService(service);
    setSub(0);
  }

  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => closeRef.current?.focus(), 60);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!mounted) return null;

  const svc = service !== null ? content.services[service] : null;
  const order = state.order.filter((k) => state.picked[k] !== undefined);

  return createPortal(
    <AnimatePresence>
      {svc && service !== null && (
        <motion.div key="svc-dialog" className="fixed inset-0 z-[120] flex items-end justify-center md:items-center md:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          <div className="absolute inset-0 bg-[#030712]/80" onClick={onClose} aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="svc-dialog-title"
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.32, ease: EASE }}
            className="relative flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-[28px] bg-[#0a0c1f] shadow-[inset_0_1px_0_rgb(255_255_255/0.1),inset_0_0_0_1px_rgb(255_255_255/0.07),0_40px_120px_-30px_rgb(0_0_0/0.9)] md:max-h-[86svh] md:max-w-[min(68rem,100%)] md:rounded-[28px]"
          >
            {(() => {
              const Icon = SERVICE_ICONS[svc.id];
              const tab = svc.subs[sub] ?? svc.subs[0];
              const key = slotKey(service, sub);
              const picked = state.picked[key];
              const pos = order.indexOf(key);
              const discount = discountForIndex(pos >= 0 ? pos : order.length, content.discount);
              const addonCount = tab.addons.reduce((n, g) => n + g.items.length, 0);
              // This service's own lines in the plan, packages after bundle discount plus extras.
              const svcItems = cart.items.filter((it) => it.key.startsWith(`${service}-`));
              const svcTotal = svcItems.reduce((n, it) => n + (it.price ?? 0), 0);
              const svcCustom = svcItems.some((it) => it.price === null);
              return (
                <>
                  {/* header */}
                  <div className="shrink-0 border-b border-white/[0.06] px-[clamp(1.1rem,2.4vw,2rem)] pb-4 pt-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(140deg,#7b61ff,#22a8ff)] text-white shadow-[0_10px_30px_-10px_rgb(123_97_255/0.9)]">
                          <Icon className="size-[1.1rem]" strokeWidth={1.8} />
                        </span>
                        <div className="min-w-0">
                          <h2 id="svc-dialog-title" className="m-0">
                            <span className="block truncate font-footer-display text-[clamp(1.3rem,2vw,1.75rem)] font-medium leading-tight tracking-[-0.03em] text-white">{svc.label}</span>
                          </h2>
                          <p className="mt-0.5 text-[0.78rem] text-white/45">
                            {discount > 0 ? `${Math.round(discount * 100)}% off this service as part of your bundle` : addonCount > 0 ? "Pick a package, then add any extras" : "Pick a package"}
                          </p>
                        </div>
                      </div>
                      <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="grid size-10 shrink-0 place-items-center rounded-full bg-white/[0.05] text-white/70 outline-none ring-1 ring-white/10 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-[#7ce9ff]/70">
                        <X className="size-4" />
                      </button>
                    </div>

                    {svc.subs.length > 1 && (
                      <div role="tablist" aria-label={`${svc.label} options`} className="mt-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
                        {svc.subs.map((s, i) => {
                          const on = i === sub;
                          const has = state.picked[slotKey(service, i)] !== undefined;
                          return (
                            <button
                              key={s.label}
                              type="button"
                              role="tab"
                              aria-selected={on}
                              onClick={() => setSub(i)}
                              className={cn(
                                "relative isolate shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[0.8rem] font-medium outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-[#7ce9ff]/70",
                                on ? "text-white" : "text-white/55 ring-1 ring-white/10 hover:text-white",
                              )}
                            >
                              {on && <motion.span layoutId="svc-tab" transition={{ type: "spring", stiffness: 380, damping: 32 }} className="absolute inset-0 -z-10 rounded-full bg-[linear-gradient(120deg,#7b61ff,#5b7cff)]" />}
                              {s.label}
                              {has && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-[#22d8ff] align-middle" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* body: packages, and beside them the extras, always in view */}
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-[clamp(1.1rem,2.4vw,2rem)] py-6 [scrollbar-width:thin]" data-lenis-prevent>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={sub}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18, ease: EASE }}
                        className={cn("grid gap-6", addonCount > 0 && "lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-7")}
                      >
                        <section aria-label="Packages">
                          <div className="grid items-stretch gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,15.5rem),1fr))]">
                            {tab.pkgs.map((pkg, pi) => (
                              <PackageCard
                                key={pkg.name}
                                pkg={pkg}
                                index={pi}
                                basis={basisFor(tab.pkgs, pi)}
                                selected={picked === pi}
                                discount={discount}
                                onToggle={() => dispatch({ type: "toggle", key, index: pi })}
                              />
                            ))}
                          </div>
                        </section>

                        {addonCount > 0 && (
                          <section aria-labelledby="svc-extras-title" className="lg:sticky lg:top-0 lg:self-start">
                            <div className="mb-3 flex items-baseline justify-between gap-3 px-1">
                              <h3 id="svc-extras-title" className="font-footer-display text-[1rem] font-semibold tracking-[-0.02em] text-white">Extras</h3>
                              <span className="text-[0.75rem] text-white/45">Full price, per unit</span>
                            </div>
                            <div className="overflow-hidden rounded-[20px] bg-[linear-gradient(165deg,rgb(255_255_255/0.04),rgb(255_255_255/0.012))] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08)]">
                              {tab.addons.map((group, ci) => (
                                <div key={`${group.cat}-${ci}`} className={cn(ci > 0 && "border-t border-white/[0.07]")}>
                                  {group.cat && <p className="px-4 pb-1 pt-3.5 text-[0.76rem] font-medium text-[#c9c2ff]">{group.cat}</p>}
                                  <ul className="divide-y divide-white/[0.06]">
                                    {group.items.map((a, ai) => {
                                      const k = addonKey(service, sub, ci, ai);
                                      return <AddonRow key={k} addon={a} qty={state.qty[k] ?? 0} onChange={(d) => dispatch({ type: "qty", key: k, delta: d })} />;
                                    })}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          </section>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* footer */}
                  <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/[0.06] px-[clamp(1.1rem,2.4vw,2rem)] py-3.5">
                    <div className="flex min-w-0 items-end gap-[clamp(1rem,3vw,2.25rem)] whitespace-nowrap">
                      <div>
                        <p className="text-[0.75rem] text-white/45">{svc.label}</p>
                        <p className="font-footer-display text-[1.15rem] font-semibold tracking-[-0.02em] text-white tabular-nums">
                          {svcItems.length ? (
                            <>
                              {money(svcTotal)}
                              {svcCustom ? "+" : ""}
                            </>
                          ) : (
                            <span className="text-white/35">Nothing yet</span>
                          )}
                        </p>
                      </div>
                      <div className="hidden sm:block">
                        <p className="text-[0.75rem] text-white/45">
                          Whole plan, {cart.items.length} {cart.items.length === 1 ? "item" : "items"}
                        </p>
                        <p className="font-footer-display text-[1.15rem] font-semibold tracking-[-0.02em] text-white/80 tabular-nums">
                          <AnimatedNumber value={cart.total} />
                          {cart.hasCustom ? "+" : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <LiquidButton variant="outline" size="md" onClick={onClose} className="hidden sm:inline-flex">
                        Keep browsing
                      </LiquidButton>
                      <LiquidButton
                        variant="glow"
                        size="md"
                        glowColor="cyan"
                        onClick={onReview}
                        disabled={cart.items.length === 0}
                        trailingIcon={<ArrowRight className="size-4" aria-hidden />}
                      >
                        Review plan
                      </LiquidButton>
                    </div>
                  </div>
                </>
              );
            })()}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
