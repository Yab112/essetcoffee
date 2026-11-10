"use client";

import { useEffect, type MouseEvent } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

// Pre-hydration taps are handled by themeToggleScript (src/lib/theme-toggle-script.ts).
declare global {
  interface Window {
    __themeToggleReady?: boolean;
  }
  interface Event {
    __themeToggled?: boolean;
  }
}

export function ThemeToggle({ className }: { className?: string }) {
  const { setTheme } = useTheme();

  useEffect(() => {
    window.__themeToggleReady = true;
  }, []);

  function onClick(e: MouseEvent) {
    const isDark = document.documentElement.classList.contains("dark");
    // A click React replays after hydration may already have been handled by
    // the inline script: just sync next-themes with what's on screen.
    if (e.nativeEvent.__themeToggled) setTheme(isDark ? "dark" : "light");
    else setTheme(isDark ? "light" : "dark");
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      aria-label="Toggle theme"
      data-theme-toggle=""
      onClick={onClick}
    >
      <Sun className="size-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
      <Moon className="absolute size-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
    </Button>
  );
}
