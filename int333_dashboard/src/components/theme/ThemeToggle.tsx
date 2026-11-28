"use client";

import React from "react";
import { useTheme } from "./ThemeProvider";
import { Sun, Moon, Laptop } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();

  return (
    <div className="flex items-center gap-1 p-1 bg-surface-subtle border border-border rounded-apple-pill">
      <button
        type="button"
        onClick={() => setTheme("light")}
        className={`p-1.5 rounded-full transition-all duration-200 ${
          theme === "light"
            ? "bg-surface shadow-apple-subtle text-primary"
            : "text-content-secondary hover:text-content-primary"
        }`}
        title="Light theme"
        aria-label="Light theme"
      >
        <Sun className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={() => setTheme("dark")}
        className={`p-1.5 rounded-full transition-all duration-200 ${
          theme === "dark"
            ? "bg-surface shadow-apple-subtle text-primary"
            : "text-content-secondary hover:text-content-primary"
        }`}
        title="Dark theme"
        aria-label="Dark theme"
      >
        <Moon className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={() => setTheme("system")}
        className={`p-1.5 rounded-full transition-all duration-200 ${
          theme === "system"
            ? "bg-surface shadow-apple-subtle text-primary"
            : "text-content-secondary hover:text-content-primary"
        }`}
        title="System preference"
        aria-label="System preference"
      >
        <Laptop className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
