/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "#F5F5F7", // Apple standard light gray background
        surface: "rgba(255, 255, 255, 0.65)", // Frosted glass surface
        primary: {
          50: "#f0f7ff",
          100: "#e0effe",
          200: "#bae0fd",
          300: "#7cc8fc",
          400: "#38aef9",
          500: "#0071E3", // Apple Blue
          600: "#005bb5",
          700: "#00478f",
          800: "#003d7a",
          900: "#00305f",
          950: "#001e3d",
        },
        accent: {
          50: "#fdf4ff",
          100: "#fae8ff",
          500: "#AF52DE", // Apple Purple
          600: "#9333ea",
          700: "#7e22ce",
        }
      },
      fontFamily: {
        sans: ["SF Pro Display", "Outfit", "Inter", "sans-serif"],
      },
      backdropBlur: {
        xs: "2px",
        xl: "24px",
      },
      boxShadow: {
        "glass-sm": "0 2px 12px 0 rgba(0, 0, 0, 0.03)",
        "glass": "0 10px 40px 0 rgba(0, 0, 0, 0.06)",
        "glass-lg": "0 20px 50px 0 rgba(0, 0, 0, 0.1)",
      },
      borderWidth: {
        "glass": "1px",
      },
      borderColor: {
        "glass": "rgba(255, 255, 255, 0.4)",
      },
      backgroundImage: {
        "cyber-gradient": "linear-gradient(135deg, #E8EBF5 0%, #F5F5F7 100%)",
        "liquid-gradient": "linear-gradient(135deg, rgba(236,242,255,0.7) 0%, rgba(255,235,235,0.7) 50%, rgba(245,245,247,0.7) 100%)",
      }
    },
  },
  plugins: [],
}
