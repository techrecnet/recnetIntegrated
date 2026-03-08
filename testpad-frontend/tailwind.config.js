/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      // LMS-Frontend Color Palette
      colors: {
        primary: {
          50: "#f0f7f5",
          100: "#d4eceb",
          200: "#b0e1e1",
          300: "#84d0cb",
          400: "#5bbab4",
          500: "#0f3d30",
          600: "#0d3329",
          700: "#0a2820",
          800: "#081f18",
          900: "#051410"
        },
        secondary: {
          50: "#fef5f0",
          100: "#fce8dd",
          200: "#f9d6c9",
          300: "#f5bfa8",
          400: "#d5794b",
          500: "#d5794b",
          600: "#b86840",
          700: "#9b5636",
          800: "#7e452c",
          900: "#613522"
        },
        background: {
          light: "#f6f2eb",
          paper: "#ffffff",
          dark: "#1b1a17"
        },
        text: {
          primary: "#1b1a17",
          secondary: "#5b564f"
        },
        border: {
          light: "rgba(27,26,23,0.08)"
        }
      },

      // Typography (Manrope + Fraunces)
      fontFamily: {
        sans: ['"Manrope"', "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        serif: ['"Fraunces"', "Georgia", "serif"],
        heading: ['"Fraunces"', "Georgia", "serif"]
      },

      // Shadows matching LMS style
      boxShadow: {
        soft: "0 8px 24px rgba(15, 23, 42, 0.08)",
        card: "0 12px 32px rgba(15, 23, 42, 0.12)",
        md: "0 14px 35px rgba(20,17,12,0.06)",
        lg: "0 20px 50px rgba(20,17,12,0.08)",
        accent: "0 8px 24px rgba(213,121,75,0.1)"
      },

      // Border radius matching LMS (14px)
      borderRadius: {
        DEFAULT: "14px",
        sm: "8px",
        md: "12px",
        lg: "14px",
        xl: "16px",
        full: "9999px"
      },

      // Custom spacing
      spacing: {
        gutter: "2rem"
      }
    }
  },
  plugins: []
};
