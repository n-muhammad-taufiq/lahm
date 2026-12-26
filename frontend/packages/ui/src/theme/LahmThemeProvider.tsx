import { darkTheme, lightTheme } from '@lahm/tokens';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import type {
  LahmResolvedScheme,
  LahmThemeContextValue,
  LahmThemePreference,
  LahmThemeProviderProps,
} from './types';

function isThemePreference(value: string | null): value is LahmThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

const defaultThemeValue: LahmThemeContextValue = {
  colors: lightTheme,
  resolvedScheme: 'light',
  preference: 'system',
  isDark: false,
  setPreference: () => undefined,
};

const LahmThemeContext = createContext<LahmThemeContextValue>(defaultThemeValue);

export function resolveLahmColorScheme(
  preference: LahmThemePreference,
  systemScheme: 'light' | 'dark' | 'unspecified' | null | undefined,
): LahmResolvedScheme {
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  return systemScheme === 'dark' ? 'dark' : 'light';
}

export function LahmThemeProvider({
  children,
  initialPreference = 'system',
  persistence,
}: LahmThemeProviderProps) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<LahmThemePreference>(initialPreference);

  useEffect(() => {
    if (!persistence) {
      return;
    }

    let isCancelled = false;

    const loadPreference = async () => {
      try {
        const stored = await persistence.getPreference();
        if (!isCancelled && isThemePreference(stored)) {
          setPreferenceState(stored);
        }
      } catch {
        // Leave the current resolved preference unchanged if storage read fails.
      }
    };

    void loadPreference();

    return () => {
      isCancelled = true;
    };
  }, [persistence]);

  const setPreference = useCallback(
    (next: LahmThemePreference) => {
      setPreferenceState(next);
      if (persistence) {
        void Promise.resolve(persistence.setPreference(next)).catch(() => {
          // Non-fatal persistence failure; in-memory preference remains applied.
        });
      }
    },
    [persistence],
  );

  const value = useMemo<LahmThemeContextValue>(() => {
    const resolvedScheme = resolveLahmColorScheme(preference, systemScheme);
    const colors = resolvedScheme === 'dark' ? darkTheme : lightTheme;
    return {
      colors,
      resolvedScheme,
      preference,
      isDark: resolvedScheme === 'dark',
      setPreference,
    };
  }, [preference, setPreference, systemScheme]);

  return <LahmThemeContext.Provider value={value}>{children}</LahmThemeContext.Provider>;
}

export function useLahmTheme(): LahmThemeContextValue {
  return useContext(LahmThemeContext);
}
