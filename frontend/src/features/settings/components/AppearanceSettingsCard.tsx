import { Check, Monitor, Moon, Palette, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { ACCENT_PRESET_OPTIONS, THEME_MODE_OPTIONS, type ThemeMode } from "../types/theme";

const MODE_ICONS: Record<ThemeMode, typeof Sun> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
};

function AppearanceSettingsCard() {
  const { mode, accent, resolvedMode, setMode, setAccent, resetTheme } = useTheme();

  return (
    <section className="card p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Palette size={19} />
          </span>
          <div>
            <h2 className="font-semibold text-foreground">Appearance</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose how Aashrya looks for you on this device.
            </p>
          </div>
        </div>
        <button type="button" className="btn-ghost h-9 px-3 text-xs" onClick={resetTheme}>
          Reset
        </button>
      </div>

      <div className="mt-6 space-y-6">
        <div>
          <p className="text-sm font-medium text-foreground">Theme mode</p>
          <p className="mt-1 text-xs text-muted-foreground">
            System follows your device setting. Current: <span className="font-medium text-foreground">{resolvedMode}</span>.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Theme mode">
            {THEME_MODE_OPTIONS.map((option) => {
              const Icon = MODE_ICONS[option.value];
              const selected = mode === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setMode(option.value)}
                  className={`flex items-start gap-3 rounded-xl border px-3 py-3 text-left transition ${
                    selected
                      ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                      : "border-border bg-card hover:bg-muted/60"
                  }`}
                >
                  <span className={`mt-0.5 ${selected ? "text-primary" : "text-muted-foreground"}`}>
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">{option.label}</span>
                    <span className="block text-xs text-muted-foreground">{option.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-sm font-medium text-foreground">Accent color</p>
          <p className="mt-1 text-xs text-muted-foreground">Used for buttons, active navigation, and focus highlights.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ACCENT_PRESET_OPTIONS.map((option) => {
              const selected = accent === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setAccent(option.value)}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                    selected
                      ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                      : "border-border bg-card hover:bg-muted/60"
                  }`}
                >
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded-full border border-black/10"
                    style={{ backgroundColor: option.swatch }}
                    aria-hidden="true"
                  >
                    {selected ? <Check size={12} className="text-white" /> : null}
                  </span>
                  <span className="text-sm font-medium text-foreground">{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-3">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Preview</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="btn-primary h-9 px-3 text-xs">Primary action</span>
            <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              Accent badge
            </span>
            <span className="rounded-lg bg-primary/10 px-2 py-1 text-xs font-medium text-primary">Active item</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AppearanceSettingsCard;
