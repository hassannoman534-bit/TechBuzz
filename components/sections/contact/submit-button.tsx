"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import { LiquidButton } from "@/components/ui/liquid-button";

type SubmitButtonProps = { label: string; sendingLabel: string; sending: boolean; className?: string };

/** The form's send button: the site's liquid glass button, large. Keeps its size while sending. */
export function SubmitButton({ label, sendingLabel, sending, className }: SubmitButtonProps) {
  return (
    <LiquidButton
      type="submit"
      variant="glow"
      size="lg"
      glowColor="cyan"
      disabled={sending}
      aria-busy={sending}
      className={className}
      leadingIcon={sending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : undefined}
      trailingIcon={sending ? undefined : <ArrowRight className="size-5" strokeWidth={1.8} aria-hidden />}
    >
      {sending ? sendingLabel : label}
    </LiquidButton>
  );
}
