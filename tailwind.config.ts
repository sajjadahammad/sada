import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f4ff",
          100: "#dbe4fe",
          200: "#bfd0fd",
          300: "#93b2fb",
          400: "#608bf6",
          500: "#3b69ee",
          600: "#274ce1",
          700: "#1e39ca",
          800: "#1d31a3",
          900: "#1d2e81",
          950: "#111b4f",
        },
        surface: {
          dark: "#0b0f19",
          card: "#111827",
          border: "#1f293d",
          muted: "#94a3b8",
        }
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        arabic: ["var(--font-cairo)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
