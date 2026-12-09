/**
 * Feature flags.
 *
 * USE_METAL_BUTTONS: when true, the three primary CTAs (navbar "Book a Call",
 * home hero primary, ImpactReveal primary) render as metal-fx MetalButtons.
 * Flip to false to revert all three to their original GlassButtons.
 */
// Off since pricing v2: every CTA is the liquid glass button. Also frees the
// WebGL contexts the metal rings used on the home page.
export const USE_METAL_BUTTONS = false;
