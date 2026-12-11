/**
 * Applique les préférences de thème (classe dark, densité) sur le document.
 * À rendre à l’intérieur de ThemeProvider.
 */
import React, { useEffect } from 'react';
import { useResolvedDark, useThemePreferences } from './themePreferences';

export function ThemeApply({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const { density } = useThemePreferences();
  const isDark = useResolvedDark();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.classList.toggle('density-compact', density === 'compact');
  }, [isDark, density]);

  return <>{children}</>;
}
