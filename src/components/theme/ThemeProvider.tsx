"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type Theme = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "briefready:theme";
const MEDIA = "(prefers-color-scheme: dark)";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readTheme(): Theme {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

function subscribeSystem(listener: () => void) {
  const query = window.matchMedia(MEDIA);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

const systemDark = () => window.matchMedia(MEDIA).matches;

interface ThemeContextValue {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Server snapshots are "system"/light; the client re-renders with real values after hydration.
  const theme = useSyncExternalStore(subscribe, readTheme, () => "system" as Theme);
  const prefersDark = useSyncExternalStore(subscribeSystem, systemDark, () => false);
  const resolvedTheme: ResolvedTheme =
    theme === "system" ? (prefersDark ? "dark" : "light") : theme;

  // Apply from the real client values (same resolver as the no-flash script), never from the
  // hydration snapshot: on the first commit `resolvedTheme` is the server fallback ("light"),
  // which would strip the `dark` class the inline script set and flash light until the
  // client snapshot re-renders.
  useEffect(() => {
    const stored = readTheme();
    const resolved: ResolvedTheme =
      stored === "system" ? (systemDark() ? "dark" : "light") : stored;
    const root = document.documentElement;
    root.classList.toggle("dark", resolved === "dark");
    root.style.colorScheme = resolved;
  }, [theme, prefersDark, resolvedTheme]);

  const setTheme = useCallback((next: Theme) => {
    try {
      if (next === "system") localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable: theme still applies for this view via emit below */
    }
    emit();
  }, []);

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
