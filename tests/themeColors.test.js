import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME_ID,
  THEME_PRESETS,
  resolveThemePreset,
} from '../src/utils/themeColors';

describe('themeColors', () => {
  it('defaults to pastel pink when id is missing or unknown', () => {
    expect(DEFAULT_THEME_ID).toBe('pink');
    expect(resolveThemePreset(undefined).id).toBe('pink');
    expect(resolveThemePreset(null).id).toBe('pink');
    expect(resolveThemePreset('unknown-color').id).toBe('pink');
  });

  it('resolves all pastel theme presets with complete tokens', () => {
    expect(THEME_PRESETS.length).toBeGreaterThanOrEqual(5);
    for (const preset of THEME_PRESETS) {
      expect(resolveThemePreset(preset.id)).toEqual(preset);
      expect(preset.swatch).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(preset.main).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(preset.hover).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(preset.soft).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(preset.glow).toBeTruthy();
    }
  });
});
