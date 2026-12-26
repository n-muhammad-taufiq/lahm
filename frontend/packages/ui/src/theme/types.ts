import type {
  LahmResolvedScheme,
  LahmThemeColors,
  LahmThemePreference,
} from '@lahm/tokens';

export type { LahmResolvedScheme, LahmThemeColors, LahmThemePreference };

export type LahmThemePersistenceAdapter = {
  getPreference: () => Promise<LahmThemePreference | null> | LahmThemePreference | null;
  setPreference: (preference: LahmThemePreference) => Promise<void> | void;
};

export type LahmThemeContextValue = {
  colors: LahmThemeColors;
  resolvedScheme: LahmResolvedScheme;
  preference: LahmThemePreference;
  isDark: boolean;
  setPreference: (next: LahmThemePreference) => void;
};

export type LahmThemeProviderProps = {
  children: React.ReactNode;
  initialPreference?: LahmThemePreference;
  persistence?: LahmThemePersistenceAdapter;
};
