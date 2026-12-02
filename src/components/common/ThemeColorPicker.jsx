import { Check } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

export function ThemeColorPicker({ compact = false, onSelect }) {
  const { themeId, themes, setThemeColor } = useTheme();

  const handleChoose = (id) => {
    const preset = setThemeColor(id);
    onSelect?.(preset);
  };

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-2 px-3 py-1.5">
        <span className="text-[11px] font-medium text-charcoal-muted">Theme</span>
        <div role="radiogroup" aria-label="Pastel theme color" className="flex items-center gap-1.5">
          {themes.map((preset) => {
            const active = preset.id === themeId;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={preset.label}
                title={preset.label}
                onClick={() => handleChoose(preset.id)}
                style={{ backgroundColor: preset.swatch }}
                className={`h-4 w-4 rounded-full transition-transform ${
                  active
                    ? 'scale-110 ring-2 ring-charcoal ring-offset-2 ring-offset-paper'
                    : 'hover:scale-110'
                }`}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Choose pastel theme color"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
    >
      {themes.map((preset) => {
        const active = preset.id === themeId;
        return (
          <button
            key={preset.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => handleChoose(preset.id)}
            style={active ? { backgroundColor: preset.soft, borderColor: preset.main } : undefined}
            className={`flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all ${
              active
                ? 'text-charcoal'
                : 'border-border bg-paper text-charcoal-muted hover:bg-sand hover:text-charcoal'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <span
                className="h-5 w-5 shrink-0 rounded-full border border-black/10"
                style={{ backgroundColor: preset.swatch }}
              />
              <span>{preset.label}</span>
            </span>
            {active ? (
              <Check className="h-3.5 w-3.5 shrink-0" style={{ color: preset.hover }} strokeWidth={2.5} />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
