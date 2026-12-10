"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme, type Theme } from "./ThemeProvider";

const NEXT: Record<Theme, Theme> = { light: "dark", dark: "system", system: "light" };
const NEXT_LABEL: Record<Theme, string> = {
  light: "Switch to dark theme",
  dark: "Switch to system theme",
  system: "Switch to light theme",
};

const ICON =
  "absolute size-5 transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const show = (t: Theme) => (theme === t ? "opacity-100 scale-100" : "opacity-0 scale-75");

  return (
    <button
      type="button"
      aria-label={NEXT_LABEL[theme]}
      title={NEXT_LABEL[theme]}
      onClick={() => setTheme(NEXT[theme])}
      className={cn(
        "relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-[var(--glass)] text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        className,
      )}
    >
      <Sun aria-hidden="true" className={cn(ICON, show("light"))} />
      <Moon aria-hidden="true" className={cn(ICON, show("dark"))} />
      <Monitor aria-hidden="true" className={cn(ICON, show("system"))} />
    </button>
  );
}

export default ThemeToggle;
