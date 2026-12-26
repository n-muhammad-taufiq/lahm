/**
 * Merchant theme compatibility layer backed by @lahm/tokens.
 * New code should use useLahmTheme() from @lahm/ui and tokens from @lahm/tokens.
 */

import '@/global.css';

import {
  darkTheme,
  fontFamilies,
  lightTheme,
  spacing as tokenSpacing,
} from '@lahm/tokens';
import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: lightTheme.onSurface,
    background: lightTheme.surface,
    backgroundElement: lightTheme.surfaceContainerLow,
    backgroundSelected: lightTheme.surfaceContainer,
    textSecondary: lightTheme.onSurfaceVariant,
    border: lightTheme.outlineVariant,
    primary: lightTheme.primary,
    primaryText: lightTheme.onPrimary,
  },
  dark: {
    text: darkTheme.onSurface,
    background: darkTheme.surface,
    backgroundElement: darkTheme.surfaceContainerLow,
    backgroundSelected: darkTheme.surfaceContainer,
    textSecondary: darkTheme.onSurfaceVariant,
    border: darkTheme.outlineVariant,
    primary: darkTheme.primary,
    primaryText: darkTheme.onPrimary,
  },
} as const;

export {
  colors,
  coreColors,
  darkTheme,
  fontFamilies,
  layout,
  lightTheme,
  radii,
  tabularNumsStyle,
  tokens,
  typography,
} from '@lahm/tokens';

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: fontFamilies.regular,
    serif: 'ui-serif',
    rounded: fontFamilies.regular,
    mono: fontFamilies.mono,
  },
  default: {
    sans: fontFamilies.regular,
    serif: 'serif',
    rounded: fontFamilies.regular,
    mono: fontFamilies.mono,
  },
  web: {
    sans: 'var(--lahm-font-sans)',
    serif: 'Georgia, serif',
    rounded: 'var(--lahm-font-sans)',
    mono: 'var(--lahm-font-mono)',
  },
});

export const Spacing = {
  half: tokenSpacing.gutterXs / 2,
  one: tokenSpacing.gutterXs,
  two: tokenSpacing.gutterSm,
  three: tokenSpacing.gutterMd,
  four: tokenSpacing.gutterLg,
  five: tokenSpacing.gutterXl,
  six: tokenSpacing.gutterXl * 2,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
