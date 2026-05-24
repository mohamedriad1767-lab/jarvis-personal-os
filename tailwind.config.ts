import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#0A0A0A",
        panel: "#111111",
        panel2: "#161616",
        line: "#242424",
        line2: "#2E2E2E",
        bone: "#F5F5F0",
        muted: "#9A9A95",
        dim: "#6E6E68",
        ok: "#4ADE80",
        warn: "#FBBF24",
        bad: "#F87171",
      },
      fontFamily: {
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
