import React, { createContext, useContext, useMemo } from 'react';
import { themes, type ThemeColors, type ThemeName } from './tokens';

interface ThemeContextValue {
  themeName: ThemeName;
  colors: ThemeColors;
}

const ThemeContext = createContext<ThemeContextValue>({
  themeName: 'pink',
  colors: themes.pink,
});

export function AppThemeProvider({
  themeName = 'pink',
  children,
}: {
  themeName?: ThemeName;
  children: React.ReactNode;
}) {
  const value = useMemo<ThemeContextValue>(
    () => ({
      themeName,
      colors: themes[themeName] ?? themes.pink,
    }),
    [themeName]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
