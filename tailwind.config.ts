import type { Config } from "tailwindcss";

/**
 * ARDOR design system — refined dark interface.
 * Palette per product spec; accent (#A3E635) is used sparingly.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0B0D12",
        surface: "#11151D",
        elevated: "#171D27",
        line: "#252D39",
        fg: "#F3F5F8",
        muted: "#929BAA",
        accent: "#A3E635",
        success: "#34D399",
        warning: "#FBBF24",
        danger: "#F87171",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
      },
      fontSize: {
        "2xs": ["0.75rem", { lineHeight: "1.0625rem" }],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(0 0 0 / 0.3)",
        pop: "0 8px 24px -8px rgb(0 0 0 / 0.6)",
      },
    },
  },
  plugins: [],
};

export default config;
