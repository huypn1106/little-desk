import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import {
  THEME_PRESETS,
  applyThemeColor,
  getStoredThemeId,
  resolveThemePreset,
} from '../utils/themeColors';

export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(() => {
    const initialId = getStoredThemeId();
    applyThemeColor(initialId);
    return initialId;
  });

  useEffect(() => {
    applyThemeColor(themeId);
  }, [themeId]);

  const setThemeColor = useCallback((nextId) => {
    const applied = applyThemeColor(nextId);
    setThemeId(applied.id);
    return applied;
  }, []);

  const activeTheme = useMemo(() => resolveThemePreset(themeId), [themeId]);

  const value = useMemo(
    () => ({
      themeId,
      activeTheme,
      themes: THEME_PRESETS,
      setThemeColor,
    }),
    [themeId, activeTheme, setThemeColor]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
