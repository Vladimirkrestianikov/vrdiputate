import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        steppe: "#0c3b66", // глубокий синий
        dune: "#f5f3eb",   // песочный фон
        sky: "#2db5c0",    // бирюза Казахстана
        gold: "#f2c94c"    // золотой акцент
      }
    }
  },
  plugins: []
};

export default config;
