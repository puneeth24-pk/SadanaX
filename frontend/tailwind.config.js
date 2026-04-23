/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          light: "#FF66CC", // Professional Pink Light
          DEFAULT: "#FF00A0", // Main Pink
          dark: "#D40081",
        },
        lavender: {
          light: "#F3F0FF",
          DEFAULT: "#9F7AEA",
          dark: "#805AD5",
        },
        emerald: {
          light: "#F0FFF4",
          DEFAULT: "#48BB78",
          dark: "#38A169",
        },
        background: "#FFFFFF",
        surface: "#FDF2F8", // Soft Lavender-Pink surface
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
}
