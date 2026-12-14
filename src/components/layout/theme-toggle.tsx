"use client";

import { useState } from "react";
import { Moon, Sun, SunMoon } from "lucide-react";

type Theme = "light" | "dark";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  function toggleTheme() {
    const current: Theme = document.documentElement.classList.contains("dark") ? "dark" : "light";
    const next: Theme = current === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    try { localStorage.setItem("absu-theme", next); } catch {}
    setTheme(next);
  }

  const label = theme === "dark" ? "Switch to light mode" : theme === "light" ? "Switch to dark mode" : "Toggle colour theme";
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="grid size-10 shrink-0 place-items-center rounded-full border border-stone-200 bg-white text-stone-700 transition hover:bg-stone-100 focus-visible:outline-offset-4"
    >
      {theme === "dark" ? <Sun className="size-[18px]" aria-hidden /> : theme === "light" ? <Moon className="size-[18px]" aria-hidden /> : <SunMoon className="size-[18px]" aria-hidden />}
    </button>
  );
}
