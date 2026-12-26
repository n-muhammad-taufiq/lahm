import {
  coreColors,
  fontFamilies,
  lightTheme,
  radii,
  spacing,
} from '@lahm/tokens';

/**
 * Compatibility shim over @lahm/tokens for existing Customer screens.
 * New screens should consume useLahmTheme() and @lahm/tokens directly.
 */
export const customerColors = {
  primary: lightTheme.primary,
  primaryPressed: lightTheme.primaryHover,
  onPrimary: lightTheme.onPrimary,
  background: lightTheme.surface,
  surfaceLow: lightTheme.surfaceContainerLow,
  surface: lightTheme.surfaceContainer,
  surfaceHigh: lightTheme.surfaceContainerHigh,
  text: lightTheme.onSurface,
  textMuted: lightTheme.onSurfaceVariant,
  textSubtle: coreColors.secondaryText,
  border: lightTheme.outlineVariant,
  closed: lightTheme.onSurfaceVariant,
  error: lightTheme.error,
  warning: lightTheme.warning,
  info: lightTheme.info,
} as const;

export const customerSpacing = {
  page: spacing.pageMargin,
  xs: spacing.gutterXs,
  sm: spacing.gutterSm,
  md: spacing.gutterCard,
  lg: spacing.gutterMd,
  section: spacing.section,
} as const;

export const customerRadii = {
  sm: radii.sm,
  default: radii.default,
  md: radii.md,
  lg: radii.lg,
  full: radii.full,
} as const;

export const customerType = {
  regular: fontFamilies.regular,
  medium: fontFamilies.medium,
  semibold: fontFamilies.semibold,
  bold: fontFamilies.bold,
} as const;
