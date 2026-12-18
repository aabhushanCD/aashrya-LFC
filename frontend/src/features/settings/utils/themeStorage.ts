import {
  ACCENT_PRESET_VALUES,
  DEFAULT_THEME_PREFERENCE,
  THEME_MODE_VALUES,
  THEME_STORAGE_KEY,
  type AccentPreset,
  type ResolvedThemeMode,
  type ThemeMode,
  type ThemePreference,
} from "../types/theme";

const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === "string" && THEME_MODE_VALUES.includes(value as ThemeMode);
}

function isAccentPreset(value: unknown): value is AccentPreset {
  return typeof value === "string" && ACCENT_PRESET_VALUES.includes(value as AccentPreset);
}

export function getSystemThemeMode(): ResolvedThemeMode {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "light";
  return window.matchMedia(DARK_MEDIA_QUERY).matches ? "dark" : "light";
}

export function resolveThemeMode(mode: ThemeMode): ResolvedThemeMode {
  return mode === "system" ? getSystemThemeMode() : mode;
}

export function parseThemePreference(value: unknown): ThemePreference {
  if (!value || typeof value !== "object") return DEFAULT_THEME_PREFERENCE;
  const record = value as Record<string, unknown>;
  return {
    mode: isThemeMode(record.mode) ? record.mode : DEFAULT_THEME_PREFERENCE.mode,
    accent: isAccentPreset(record.accent) ? record.accent : DEFAULT_THEME_PREFERENCE.accent,
  };
}

export function readStoredThemePreference(): ThemePreference {
  if (typeof window === "undefined") return DEFAULT_THEME_PREFERENCE;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_PREFERENCE;
    return parseThemePreference(JSON.parse(raw));
  } catch {
    return DEFAULT_THEME_PREFERENCE;
  }
}

export function storeThemePreference(preference: ThemePreference): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(preference));
  } catch {
    // Ignore storage failures (private mode / quota) and keep the in-memory theme.
  }
}

export function applyThemePreference(preference: ThemePreference): ResolvedThemeMode {
  const resolved = resolveThemeMode(preference.mode);
  if (typeof document === "undefined") return resolved;
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.dataset.accent = preference.accent;
  root.dataset.themeMode = preference.mode;
  root.style.colorScheme = resolved;
  return resolved;
}

export function subscribeToSystemThemeChange(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(DARK_MEDIA_QUERY);
  const handler = () => callback();
  if (typeof media.addEventListener === "function") {
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }
  media.addListener(handler);
  return () => media.removeListener(handler);
}
