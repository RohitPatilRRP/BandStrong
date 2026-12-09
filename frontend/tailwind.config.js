/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          bg: "var(--bs-bg)",
          surface: "var(--bs-surface)",
          card: "var(--bs-card)",
          border: "var(--bs-border)",
          emerald: "#10B981",
          amber: "#F59E0B",
          cyan: "#06B6D4",
          rose: "#F43F5E",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
    },
  },
  plugins: [],
};
