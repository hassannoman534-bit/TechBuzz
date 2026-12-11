/**
 * The site's button is now the shiny one. This name stays so every existing
 * import keeps working; new code can import ShinyButton directly.
 *
 * The liquid glass implementation is still here, in liquid-button-legacy.tsx,
 * so the whole site can go back to it by pointing this file at that one.
 *
 * Going back means replacing the whole block below, not only the path: that
 * file exports LiquidButton and LiquidButtonProps under their own names, so
 * changing just the `from` target does not compile. Paste this instead:
 *
 *   export {
 *     LiquidButton,
 *     LiquidButton as default,
 *     type LiquidButtonProps,
 *     type LiquidButtonVariant,
 *     type LiquidButtonSize,
 *     type LiquidGlowColor,
 *   } from "./liquid-button-legacy";
 *
 * Nothing else needs touching; liquid-button.css is still there for it.
 */
export {
  ShinyButton as LiquidButton,
  ShinyButton as default,
  type ShinyButtonProps as LiquidButtonProps,
  type ShinyButtonVariant as LiquidButtonVariant,
  type ShinyButtonSize as LiquidButtonSize,
  type ShinyGlowColor as LiquidGlowColor,
} from "./shiny-button";
