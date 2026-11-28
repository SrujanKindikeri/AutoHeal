import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Semantic LifeFlow palette
        surface: {
          background: "#F2F4FC",
          card: "#FFFFFF",
          primary: "#FFFFFF",
          secondary: "#F6F8FD",
          elevated: "#FFFFFF",
          glass: "rgba(255, 255, 255, 0.92)",
          "glass-hover": "rgba(255, 255, 255, 0.98)",
          "glass-card": "rgba(255, 255, 255, 0.95)",
        },
        border: {
          default: "#E8EBF2",
          subtle: "#F0F2F7",
          glass: "#E8EBF2",
          "glass-hover": "#D5DAE6",
          strong: "#D5DAE6",
          focus: "#2964EE",
        },
        content: {
          primary: "#171923",
          secondary: "#8B91A3",
          muted: "#A0A5B5",
          inverse: "#FFFFFF",
        },
        accent: {
          blue: "#2964EE",
          "blue-hover": "#1D4ED8",
          purple: "#8B5CF6",
          "purple-hover": "#7C3AED",
          pink: "#EC4899",
          gold: "#F59E0B",
          emerald: "#10B981",
          coral: "#EF4444",
          "coral-hover": "#DC2626",
        },
        // MovieFlow Legacy Shorthands
        mf: {
          dark: "#F2F4FC",
          card: "#FFFFFF",
          subtle: "#F6F8FD",
          border: "#E8EBF2",
          accent: "#2964EE",
          "accent-hover": "#1D4ED8",
          gold: "#F59E0B",
          purple: "#8B5CF6",
        },
        // shadcn-style semantic tokens wired to CSS variables (globals.css :root)
        theme: {
          background: "var(--background)",
          "background-secondary": "var(--background-secondary)",
          "background-tertiary": "var(--background-tertiary)",
          foreground: "var(--foreground)",
          "foreground-secondary": "var(--foreground-secondary)",
          "muted-foreground": "var(--muted-foreground)",
          card: "var(--card)",
          "card-foreground": "var(--card-foreground)",
          popover: "var(--popover)",
          "popover-foreground": "var(--popover-foreground)",
          primary: "var(--primary)",
          "primary-foreground": "var(--primary-foreground)",
          secondary: "var(--secondary)",
          "secondary-foreground": "var(--secondary-foreground)",
          muted: "var(--muted)",
          accent: "var(--accent)",
          "accent-foreground": "var(--accent-foreground)",
          input: "var(--input)",
          ring: "var(--ring)",
          sidebar: "var(--sidebar)",
          "sidebar-foreground": "var(--sidebar-foreground)",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "SF Pro Display",
          "SF Pro Text",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "sans-serif",
        ],
        mono: [
          "SF Mono",
          "ui-monospace",
          "Menlo",
          "Monaco",
          "Cascadia Mono",
          "Consolas",
          "monospace",
        ],
      },
      fontSize: {
        "display-2xl": ["4.5rem", { lineHeight: "1.05", letterSpacing: "-0.03em" }],
        "display-xl": ["3.75rem", { lineHeight: "1.1", letterSpacing: "-0.025em" }],
        "display-lg": ["3rem", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        "heading-xl": ["2.25rem", { lineHeight: "1.2", letterSpacing: "-0.015em" }],
        "heading-lg": ["1.75rem", { lineHeight: "1.25", letterSpacing: "-0.01em" }],
        "heading-md": ["1.375rem", { lineHeight: "1.3", letterSpacing: "-0.005em" }],
        "heading-sm": ["1.125rem", { lineHeight: "1.4", letterSpacing: "0em" }],
        "body-lg": ["1rem", { lineHeight: "1.5" }],
        "body-md": ["0.875rem", { lineHeight: "1.5" }],
        "body-sm": ["0.75rem", { lineHeight: "1.45" }],
        caption: ["0.6875rem", { lineHeight: "1.4", letterSpacing: "0.02em" }],
      },
      boxShadow: {
        glass: "0 10px 30px -5px rgba(20, 30, 60, 0.05), 0 2px 8px -2px rgba(0, 0, 0, 0.02)",
        "glass-elevated":
          "0 16px 40px -8px rgba(20, 30, 60, 0.08), 0 4px 14px -2px rgba(0, 0, 0, 0.03)",
        "glow-blue": "0 0 30px -5px rgba(41, 100, 238, 0.25)",
        "glow-purple": "0 0 30px -5px rgba(139, 92, 246, 0.25)",
      },
      backdropBlur: {
        xs: "2px",
        glass: "20px",
      },
      animation: {
        "fade-in": "fadeIn 0.25s ease-out forwards",
        "scale-in": "scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "slide-up": "slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards",
      },
      keyframes: {
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        scaleIn: {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
