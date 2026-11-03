export const THEME_COLOR = {
  light: "#fcfcfb",
  dark: "#121212",
} as const;

export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

declare global {
  interface Window {
    applyTheme: (theme: Theme) => void;
  }
}
