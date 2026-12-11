import type { Config } from "tailwindcss";
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
      colors: {
        brand: { 500: "#6d28d9", 600: "#5b21b6", 700: "#4c1d95" },
        category: { concert: "#db2777", conference: "#2563eb", sports: "#059669", theatre: "#d97706" }
      },
      borderRadius: { card: "1rem" },
      boxShadow: { soft: "0 8px 30px rgba(0,0,0,0.08)" }
    }
  },
  plugins: []
} satisfies Config;
