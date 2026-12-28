import { createContext, useCallback, useContext, useEffect, useState } from "react";

/** User preference; "system" follows the device's light/dark setting. */
export type ThemePref = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";

export const THEME_KEY = "hkcard.theme.v1";

const isPref = (v: string | null): v is ThemePref => v === "dark" || v === "light" || v === "system";

export function systemTheme(): ResolvedTheme {
  try {
    return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function resolveTheme(pref: ThemePref): ResolvedTheme {
  return pref === "system" ? systemTheme() : pref;
}

export function storedPref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return isPref(v) ? v : "system";
  } catch {
    return "system";
  }
}

/** Set <html data-theme> (index.css keys all light overrides off it) and persist. */
export function applyTheme(pref: ThemePref) {
  const resolved = resolveTheme(pref);
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
  try {
    localStorage.setItem(THEME_KEY, pref);
  } catch {
    /* ignore */
  }
  return resolved;
}

export interface ThemeState {
  pref: ThemePref;
  resolved: ResolvedTheme;
  setPref: (p: ThemePref) => void;
  /** Flip straight between light and dark (used by the header button). */
  toggle: () => void;
}

export const ThemeContext = createContext<ThemeState | null>(null);
export const useTheme = () => useContext(ThemeContext)!;

export function useThemeState(): ThemeState {
  const [pref, setPrefState] = useState<ThemePref>(storedPref);
  const [resolved, setResolved] = useState<ResolvedTheme>(() => resolveTheme(storedPref()));

  useEffect(() => {
    setResolved(applyTheme(pref));
    if (pref !== "system") return;
    // follow OS changes while on "system"
    const mq = window.matchMedia?.("(prefers-color-scheme: light)");
    if (!mq) return;
    const onChange = () => setResolved(applyTheme("system"));
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, [pref]);

  const setPref = useCallback((p: ThemePref) => setPrefState(p), []);
  const toggle = useCallback(
    () => setPrefState((p) => (resolveTheme(p) === "dark" ? "light" : "dark")),
    [],
  );

  return { pref, resolved, setPref, toggle };
}
