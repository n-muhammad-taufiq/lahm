import tokensData from './tokens.json';

export type LahmFontWeight = '400' | '500' | '600' | '700';

export type LahmTypographyToken = {
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly fontWeight: LahmFontWeight;
  readonly letterSpacing: number;
};

export type LahmThemeColors = {
  readonly surface: string;
  readonly onSurface: string;
  readonly surfaceContainerLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly onSurfaceVariant: string;
  readonly outlineVariant: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryHover: string;
  readonly success: string;
  readonly onSuccess: string;
  readonly warning: string;
  readonly onWarning: string;
  readonly error: string;
  readonly onError: string;
  readonly info: string;
  readonly onInfo: string;
  readonly secondaryText: string;
};

export type LahmCoreColors = {
  readonly primaryTeal: string;
  readonly deepTeal: string;
  readonly offWhite: string;
  readonly primaryText: string;
  readonly secondaryText: string;
  readonly neutralBorder: string;
};

export type LahmThemePreference = 'system' | 'light' | 'dark';
export type LahmResolvedScheme = 'light' | 'dark';

export const tokens = tokensData;

export const coreColors: LahmCoreColors = tokensData.colors.core;
export const lightTheme: LahmThemeColors = tokensData.colors.light;
export const darkTheme: LahmThemeColors = tokensData.colors.dark;

export const colors = {
  core: coreColors,
  light: lightTheme,
  dark: darkTheme,
} as const;

export const fontFamilies = tokensData.fontFamily;
export const typography = {
  brandWordmark: { ...tokensData.typography.brandWordmark, fontWeight: '400' },
  displayLg: { ...tokensData.typography.displayLg, fontWeight: '700' },
  displayLgMobile: { ...tokensData.typography.displayLgMobile, fontWeight: '700' },
  headlineLg: { ...tokensData.typography.headlineLg, fontWeight: '700' },
  headlineSm: { ...tokensData.typography.headlineSm, fontWeight: '600' },
  titleMd: { ...tokensData.typography.titleMd, fontWeight: '600' },
  bodyMd: { ...tokensData.typography.bodyMd, fontWeight: '400' },
  bodySm: { ...tokensData.typography.bodySm, fontWeight: '400' },
  labelLg: { ...tokensData.typography.labelLg, fontWeight: '600' },
  labelSm: { ...tokensData.typography.labelSm, fontWeight: '600' },
  monoMd: { ...tokensData.typography.monoMd, fontWeight: '500' },
} satisfies Record<keyof typeof tokensData.typography, LahmTypographyToken>;
export const spacing = tokensData.spacing;
export const radii = tokensData.radii;
export const layout = tokensData.layout;

/** Shared React Native fontVariant style for INR prices, counts, OTPs, and timers. */
export const tabularNumsStyle: { fontVariant: ('tabular-nums')[] } = {
  fontVariant: ['tabular-nums'],
};

export type LahmSemanticColorKey = keyof LahmThemeColors;
export type LahmTypographyVariant = keyof typeof typography;
export type LahmSpacingKey = keyof typeof spacing;
export type LahmRadiusKey = keyof typeof radii;
export type LahmLayoutKey = keyof typeof layout;
export type LahmFontFamilyKey = keyof typeof fontFamilies;
export type LahmTokens = typeof tokensData;
