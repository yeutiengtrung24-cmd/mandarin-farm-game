import type { PropsWithChildren } from "react";

export const mandarinBloomThemes = [
  "spring-garden", "peach-tea", "sky-library", "matcha-study", "lavender-dusk",
  "ink-and-paper", "lantern-festival", "moon-mid-autumn", "winter-cocoa",
  "summer-citrus", "rose-valentine", "midnight-focus"
] as const;
export type MandarinBloomTheme = typeof mandarinBloomThemes[number];

export function ThemeRoot({ theme = "spring-garden", children }: PropsWithChildren<{ theme?: MandarinBloomTheme }>) {
  return <div data-theme={theme} className="mb-themed mb-theme-transition">{children}</div>;
}
