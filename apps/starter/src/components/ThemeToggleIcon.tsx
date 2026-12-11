import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  useResolvedDark,
  useThemePreferences,
} from '../lib/theme/themePreferences';

export function ThemeToggleIcon(): React.ReactElement {
  const { setColorScheme } = useThemePreferences();
  const { t } = useTranslation();
  const isDark = useResolvedDark();
  const Icon = isDark ? Sun : Moon;
  const label = t(isDark ? 'theme.switchToLight' : 'theme.switchToDark');

  return (
    <button
      type="button"
      onClick={() => setColorScheme(isDark ? 'light' : 'dark')}
      className="bank-icon-button"
      title={label}
      aria-label={label}
    >
      <Icon aria-hidden="true" size={16} />
    </button>
  );
}
