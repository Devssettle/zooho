/** @type {any} */
const config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: "#ffffff",
          subtle: "#f8fafc",
        },
        ink: {
          DEFAULT: "#09090b",
          muted: "#71717a",
          border: "#e4e4e7",
        },
        brand: {
          DEFAULT: "#1d4ed8",
          light: "#eff6ff",
          hover: "#1e40af",
        },
      },
    },
  },
  plugins: [],
};

module.exports = config;
