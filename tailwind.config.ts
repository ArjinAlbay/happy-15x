import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "var(--surface-canvas)",
        panel: "var(--surface-panel)",
        ink: {
          DEFAULT: "var(--ink-primary)",
          muted: "var(--ink-muted)",
        },
        brand: {
          yellow: "rgb(var(--brand-accent-rgb) / <alpha-value>)",
          yellowHover: "rgb(var(--brand-accent-hover-rgb) / <alpha-value>)",
          primary: "rgb(var(--brand-accent-rgb) / <alpha-value>)",
          primaryHover: "rgb(var(--brand-accent-hover-rgb) / <alpha-value>)",
          ink: "var(--brand-accent-ink)",
        },
        line: "var(--border-line)",
        status: {
          ok: "var(--status-ok)",
          wait: "var(--status-wait)",
          alert: "var(--status-alert)",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
