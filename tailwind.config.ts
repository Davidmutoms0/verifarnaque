import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        nuit: {
          50: "#eef2f9",
          100: "#d9e1f0",
          200: "#b3c2df",
          300: "#8299c6",
          400: "#5a73a9",
          500: "#3a5590",
          600: "#2a4275",
          700: "#1f325c",
          800: "#162647",
          900: "#0f1c36",
          950: "#0a1326",
        },
        fond: "#f6f7f9",
        action: {
          50: "#ecfdf9",
          100: "#cff7ee",
          500: "#14b8a6",
          600: "#0d9488",
          700: "#0f766e",
          800: "#115e59",
        },
      },
      fontFamily: {
        sans: ['"Inter Variable"', "Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      borderRadius: { carte: "1rem" },
      maxWidth: { contenu: "72rem" },
    },
  },
  plugins: [],
};
export default config;
