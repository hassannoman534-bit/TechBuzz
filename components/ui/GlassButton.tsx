/**
 * The site's button is now the liquid glass one. This name stays so every
 * existing import keeps working; new code can import LiquidButton directly.
 */
export {
  LiquidButton as GlassButton,
  LiquidButton as default,
  type LiquidButtonProps as GlassButtonProps,
  type LiquidButtonVariant as GlassButtonVariant,
  type LiquidButtonSize as GlassButtonSize,
  type LiquidGlowColor as GlassGlowColor,
} from "./liquid-button";
