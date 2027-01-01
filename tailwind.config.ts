import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        fresh: { light: "#dcfce7", DEFAULT: "#22c55e", dark: "#166534" },
        watch: { light: "#fef9c3", DEFAULT: "#eab308", dark: "#854d0e" },
        urgent: { light: "#ffedd5", DEFAULT: "#f97316", dark: "#9a3412" },
        danger: { light: "#fee2e2", DEFAULT: "#ef4444", dark: "#991b1b" },
        slate: {
          850: "#172033",
          950: "#0b1120",
        },
      },
    },
  },
  plugins: [],
};
export default config;
