import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(36 25% 84%)",
        input: "hsl(36 25% 84%)",
        ring: "hsl(175 68% 28%)",
        background: "hsl(34 42% 95%)",
        foreground: "hsl(28 18% 12%)",
        primary: {
          DEFAULT: "hsl(175 68% 28%)",
          foreground: "hsl(0 0% 100%)"
        },
        secondary: {
          DEFAULT: "hsl(36 38% 90%)",
          foreground: "hsl(28 18% 12%)"
        },
        muted: {
          DEFAULT: "hsl(38 28% 92%)",
          foreground: "hsl(30 10% 35%)"
        },
        accent: {
          DEFAULT: "hsl(28 84% 56%)",
          foreground: "hsl(0 0% 100%)"
        },
        card: {
          DEFAULT: "hsla(0 0% 100% / 0.72)",
          foreground: "hsl(28 18% 12%)"
        }
      },
      borderRadius: {
        xl: "1.25rem",
        "2xl": "1.75rem"
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        serif: ["var(--font-serif)"]
      },
      boxShadow: {
        soft: "0 24px 80px rgba(90, 63, 39, 0.12)"
      },
      backgroundImage: {
        "hero-glow":
          "radial-gradient(circle at 0% 0%, rgba(20, 135, 126, 0.20), transparent 34%), radial-gradient(circle at 100% 0%, rgba(230, 116, 49, 0.18), transparent 32%)"
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        rise: "rise 600ms ease-out both"
      }
    }
  },
  plugins: []
};

export default config;

