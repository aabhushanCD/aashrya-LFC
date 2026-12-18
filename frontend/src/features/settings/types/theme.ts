export type ThemeMode = "system" | "light" | "dark";
export type ResolvedThemeMode = "light" | "dark";
export type AccentPreset = "blue" | "teal" | "green" | "violet" | "orange" | "rose";

export interface ThemePreference {
  mode: ThemeMode;
  accent: AccentPreset;
}

export const THEME_STORAGE_KEY = "aashrya.theme";

export const DEFAULT_THEME_PREFERENCE: ThemePreference = {
  mode: "system",
  accent: "blue",
};

export const THEME_MODE_OPTIONS: Array<{ value: ThemeMode; label: string; description: string }> = [
  { value: "system", label: "System", description: "Match your device" },
  { value: "light", label: "Light", description: "Bright appearance" },
  { value: "dark", label: "Dark", description: "Low-light appearance" },
];

export const ACCENT_PRESET_OPTIONS: Array<{
  value: AccentPreset;
  label: string;
  swatch: string;
}> = [
  { value: "blue", label: "Blue", swatch: "#2563eb" },
  { value: "teal", label: "Teal", swatch: "#0f766e" },
  { value: "green", label: "Green", swatch: "#16a34a" },
  { value: "violet", label: "Violet", swatch: "#7c3aed" },
  { value: "orange", label: "Orange", swatch: "#ea580c" },
  { value: "rose", label: "Rose", swatch: "#e11d48" },
];

export const ACCENT_PRESET_VALUES = ACCENT_PRESET_OPTIONS.map((option) => option.value);
export const THEME_MODE_VALUES = THEME_MODE_OPTIONS.map((option) => option.value);
