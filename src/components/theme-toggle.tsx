"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle({ storageKey }: { storageKey?: string }) {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    setMounted(true);
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      const brand = document.documentElement.getAttribute("data-brand");
      const key =
        storageKey ?? (brand === "gondwana" ? "gondwana-theme" : "happy15x-theme");
      localStorage.setItem(key, next ? "dark" : "light");
    } catch {
      // ignore storage restrictions
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={dark ? "Açık temaya geç" : "Koyu temaya geç"}
      aria-label={dark ? "Açık temaya geç" : "Koyu temaya geç"}
      className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
    >
      {mounted && dark ? (
        <Sun className="w-4 h-4" />
      ) : (
        <Moon className="w-4 h-4" />
      )}
    </button>
  );
}
