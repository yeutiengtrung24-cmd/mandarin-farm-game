import type { HTMLAttributes, PropsWithChildren } from "react";

export type MandarinBloomMotion =
  | "breathe" | "float" | "bob" | "wave" | "wiggle" | "bounce" | "hop"
  | "spin-gentle" | "pop-in" | "slide-up" | "slide-down" | "slide-left"
  | "slide-right" | "fade-in" | "fade-up" | "zoom-in" | "shake"
  | "heartbeat" | "tada" | "sparkle" | "twinkle" | "glow" | "ring"
  | "loader" | "dots" | "confetti" | "level-up" | "swing" | "rubber"
  | "attention" | "mascot-enter" | "mascot-exit";

type Props = PropsWithChildren<HTMLAttributes<HTMLDivElement> & {
  motion?: MandarinBloomMotion;
  delayMs?: number;
}>;

export function MotionPreset({
  motion = "fade-in",
  delayMs = 0,
  className = "",
  style,
  children,
  ...props
}: Props) {
  return (
    <div
      {...props}
      className={`mb-motion mb-${motion} ${className}`.trim()}
      style={{ animationDelay: `${delayMs}ms`, ...style }}
    >
      {children}
    </div>
  );
}
