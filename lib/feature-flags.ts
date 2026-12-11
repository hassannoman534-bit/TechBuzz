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

/**
 * SHINY_IDLE_SPIN: when true, the shiny button's rim highlight turns
 * continuously at rest, the way the 21st.dev source shipped it. That repaints
 * the conic border and re-masks the dot band every frame on every button on
 * the page, so it is off by default and the shine runs on hover and focus.
 * See the measurement in the shiny button delivery note.
 */
export const SHINY_IDLE_SPIN = false;
