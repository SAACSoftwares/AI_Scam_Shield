import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        shield: {
          bg: "#050b18",
          card: "#0c162d",
          border: "#1c2d4f",
          cyan: "#38bdf8",
          emerald: "#34d399",
          danger: "#f43f5e",
          warning: "#f59e0b",
        },
      },
    },
  },
  plugins: [],
};

export default config;
