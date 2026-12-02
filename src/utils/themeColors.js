export const THEME_STORAGE_KEY = 'dear-someday-theme-color';
export const DEFAULT_THEME_ID = 'pink';

export const THEME_PRESETS = [
  {
    id: 'pink',
    label: 'Pastel Pink',
    swatch: '#F4A7BB',
    main: '#E27D98',
    hover: '#C85F7C',
    soft: '#FCEBF0',
    glow: 'rgba(226, 125, 152, 0.28)',
  },
  {
    id: 'peach',
    label: 'Pastel Peach',
    swatch: '#F5B899',
    main: '#E39168',
    hover: '#C7744B',
    soft: '#FDF0E9',
    glow: 'rgba(227, 145, 104, 0.28)',
  },
  {
    id: 'butter',
    label: 'Pastel Butter',
    swatch: '#F2D28B',
    main: '#D6A345',
    hover: '#B7862B',
    soft: '#FDF6E4',
    glow: 'rgba(214, 163, 69, 0.28)',
  },
  {
    id: 'mint',
    label: 'Pastel Mint',
    swatch: '#9AD8BA',
    main: '#58B889',
    hover: '#3E996C',
    soft: '#E9F7F0',
    glow: 'rgba(88, 184, 137, 0.28)',
  },
  {
    id: 'sky',
    label: 'Pastel Sky',
    swatch: '#9ACCF0',
    main: '#5EA8DE',
    hover: '#418CC2',
    soft: '#EAF4FC',
    glow: 'rgba(94, 168, 222, 0.28)',
  },
  {
    id: 'lavender',
    label: 'Pastel Lavender',
    swatch: '#C2B4EC',
    main: '#9B86D8',
    hover: '#7E67BF',
    soft: '#F1EEFC',
    glow: 'rgba(155, 134, 216, 0.28)',
  },
];

export function resolveThemePreset(themeId) {
  return (
    THEME_PRESETS.find((preset) => preset.id === themeId) ||
    THEME_PRESETS[0]
  );
}

export function getStoredThemeId() {
  if (typeof window === 'undefined') return DEFAULT_THEME_ID;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return resolveThemePreset(saved).id;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

export function applyThemeColor(themeId) {
  const preset = resolveThemePreset(themeId);

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.style.setProperty('--color-olive', preset.main);
    root.style.setProperty('--color-olive-hover', preset.hover);
    root.style.setProperty('--color-olive-soft', preset.soft);
    root.style.setProperty('--color-olive-glow', preset.glow);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', preset.main);
    }
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, preset.id);
    } catch {
      // Ignore storage failures in restricted browsing contexts.
    }
  }

  return preset;
}
