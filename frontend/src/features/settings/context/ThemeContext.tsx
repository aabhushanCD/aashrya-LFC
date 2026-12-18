import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  DEFAULT_THEME_PREFERENCE,
  type AccentPreset,
  type ResolvedThemeMode,
  type ThemeMode,
  type ThemePreference,
} from "../types/theme";
import {
  applyThemePreference,
  readStoredThemePreference,
  resolveThemeMode,
  storeThemePreference,
  subscribeToSystemThemeChange,
} from "../utils/themeStorage";

interface ThemeContextValue {
  mode: ThemeMode;
  accent: AccentPreset;
  resolvedMode: ResolvedThemeMode;
  setMode: (mode: ThemeMode) => void;
  setAccent: (accent: AccentPreset) => void;
  resetTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getInitialPreference(): ThemePreference {
  if (typeof window === "undefined") return DEFAULT_THEME_PREFERENCE;
  return readStoredThemePreference();
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>(getInitialPreference);
  const [resolvedMode, setResolvedMode] = useState<ResolvedThemeMode>(() => resolveThemeMode(getInitialPreference().mode));

  useEffect(() => {
    const resolved = applyThemePreference(preference);
    setResolvedMode(resolved);
    storeThemePreference(preference);
  }, [preference]);

  useEffect(() => {
    if (preference.mode !== "system") return;
    return subscribeToSystemThemeChange(() => {
      setResolvedMode(applyThemePreference({ ...preference, mode: "system" }));
    });
  }, [preference]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode: preference.mode,
      accent: preference.accent,
      resolvedMode,
      setMode: (mode) => setPreference((current) => ({ ...current, mode })),
      setAccent: (accent) => setPreference((current) => ({ ...current, accent })),
      resetTheme: () => setPreference(DEFAULT_THEME_PREFERENCE),
    }),
    [preference.accent, preference.mode, resolvedMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
