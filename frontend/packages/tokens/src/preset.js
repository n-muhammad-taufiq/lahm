const tokens = require('./tokens.json');

/**
 * Shared Tailwind / NativeWind v4 preset for Lahm.
 * Light theme is default; dark mode toggles via `.dark` class (or `[data-theme="dark"]` on web).
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'primary-teal': tokens.colors.core.primaryTeal,
        'deep-teal': tokens.colors.core.deepTeal,
        'off-white': tokens.colors.core.offWhite,
        'primary-text': tokens.colors.core.primaryText,
        'secondary-text': tokens.colors.core.secondaryText,
        'neutral-border': tokens.colors.core.neutralBorder,

        surface: 'var(--lahm-surface)',
        'on-surface': 'var(--lahm-on-surface)',
        'surface-container-low': 'var(--lahm-surface-container-low)',
        'surface-container': 'var(--lahm-surface-container)',
        'surface-container-high': 'var(--lahm-surface-container-high)',
        'on-surface-variant': 'var(--lahm-on-surface-variant)',
        'outline-variant': 'var(--lahm-outline-variant)',
        primary: 'var(--lahm-primary)',
        'on-primary': 'var(--lahm-on-primary)',
        'primary-hover': 'var(--lahm-primary-hover)',
        success: 'var(--lahm-success)',
        'on-success': 'var(--lahm-on-success)',
        warning: 'var(--lahm-warning)',
        'on-warning': 'var(--lahm-on-warning)',
        error: 'var(--lahm-error)',
        'on-error': 'var(--lahm-on-error)',
        info: 'var(--lahm-info)',
        'on-info': 'var(--lahm-on-info)',
        'semantic-secondary-text': 'var(--lahm-secondary-text)',

        'light-surface': tokens.colors.light.surface,
        'light-on-surface': tokens.colors.light.onSurface,
        'light-surface-container-low': tokens.colors.light.surfaceContainerLow,
        'light-surface-container': tokens.colors.light.surfaceContainer,
        'light-surface-container-high': tokens.colors.light.surfaceContainerHigh,
        'light-on-surface-variant': tokens.colors.light.onSurfaceVariant,
        'light-outline-variant': tokens.colors.light.outlineVariant,
        'light-primary': tokens.colors.light.primary,
        'light-on-primary': tokens.colors.light.onPrimary,
        'light-primary-hover': tokens.colors.light.primaryHover,
        'light-success': tokens.colors.light.success,
        'light-on-success': tokens.colors.light.onSuccess,
        'light-warning': tokens.colors.light.warning,
        'light-on-warning': tokens.colors.light.onWarning,
        'light-error': tokens.colors.light.error,
        'light-on-error': tokens.colors.light.onError,
        'light-info': tokens.colors.light.info,
        'light-on-info': tokens.colors.light.onInfo,
        'light-secondary-text': tokens.colors.light.secondaryText,

        'dark-surface': tokens.colors.dark.surface,
        'dark-on-surface': tokens.colors.dark.onSurface,
        'dark-surface-container-low': tokens.colors.dark.surfaceContainerLow,
        'dark-surface-container': tokens.colors.dark.surfaceContainer,
        'dark-surface-container-high': tokens.colors.dark.surfaceContainerHigh,
        'dark-on-surface-variant': tokens.colors.dark.onSurfaceVariant,
        'dark-outline-variant': tokens.colors.dark.outlineVariant,
        'dark-primary': tokens.colors.dark.primary,
        'dark-on-primary': tokens.colors.dark.onPrimary,
        'dark-primary-hover': tokens.colors.dark.primaryHover,
        'dark-success': tokens.colors.dark.success,
        'dark-on-success': tokens.colors.dark.onSuccess,
        'dark-warning': tokens.colors.dark.warning,
        'dark-on-warning': tokens.colors.dark.onWarning,
        'dark-error': tokens.colors.dark.error,
        'dark-on-error': tokens.colors.dark.onError,
        'dark-info': tokens.colors.dark.info,
        'dark-on-info': tokens.colors.dark.onInfo,
        'dark-secondary-text': tokens.colors.dark.secondaryText,
      },
      borderRadius: {
        none: `${tokens.radii.none}px`,
        sm: `${tokens.radii.sm}px`,
        DEFAULT: `${tokens.radii.default}px`,
        md: `${tokens.radii.md}px`,
        lg: `${tokens.radii.lg}px`,
        full: `${tokens.radii.full}px`,
      },
      spacing: {
        'gutter-xs': `${tokens.spacing.gutterXs}px`,
        'gutter-sm': `${tokens.spacing.gutterSm}px`,
        'gutter-card': `${tokens.spacing.gutterCard}px`,
        'gutter-md': `${tokens.spacing.gutterMd}px`,
        'gutter-lg': `${tokens.spacing.gutterLg}px`,
        'gutter-xl': `${tokens.spacing.gutterXl}px`,
        'page-margin': `${tokens.spacing.pageMargin}px`,
        section: `${tokens.spacing.section}px`,
      },
      fontFamily: {
        brand: [tokens.fontFamily.brand, 'cursive'],
        display: [tokens.fontFamily.bold, 'sans-serif'],
        headline: [tokens.fontFamily.semibold, 'sans-serif'],
        title: [tokens.fontFamily.semibold, 'sans-serif'],
        body: [tokens.fontFamily.regular, 'sans-serif'],
        medium: [tokens.fontFamily.medium, 'sans-serif'],
        label: [tokens.fontFamily.semibold, 'sans-serif'],
        mono: [tokens.fontFamily.mono, 'monospace'],
      },
      fontSize: {
        'brand-wordmark': [
          `${tokens.typography.brandWordmark.fontSize}px`,
          {
            lineHeight: `${tokens.typography.brandWordmark.lineHeight}px`,
            letterSpacing: `${tokens.typography.brandWordmark.letterSpacing}px`,
            fontWeight: tokens.typography.brandWordmark.fontWeight,
          },
        ],
        'display-lg': [
          `${tokens.typography.displayLg.fontSize}px`,
          {
            lineHeight: `${tokens.typography.displayLg.lineHeight}px`,
            letterSpacing: `${tokens.typography.displayLg.letterSpacing}px`,
            fontWeight: tokens.typography.displayLg.fontWeight,
          },
        ],
        'display-lg-mobile': [
          `${tokens.typography.displayLgMobile.fontSize}px`,
          {
            lineHeight: `${tokens.typography.displayLgMobile.lineHeight}px`,
            letterSpacing: `${tokens.typography.displayLgMobile.letterSpacing}px`,
            fontWeight: tokens.typography.displayLgMobile.fontWeight,
          },
        ],
        'headline-lg': [
          `${tokens.typography.headlineLg.fontSize}px`,
          {
            lineHeight: `${tokens.typography.headlineLg.lineHeight}px`,
            letterSpacing: `${tokens.typography.headlineLg.letterSpacing}px`,
            fontWeight: tokens.typography.headlineLg.fontWeight,
          },
        ],
        'headline-sm': [
          `${tokens.typography.headlineSm.fontSize}px`,
          {
            lineHeight: `${tokens.typography.headlineSm.lineHeight}px`,
            letterSpacing: `${tokens.typography.headlineSm.letterSpacing}px`,
            fontWeight: tokens.typography.headlineSm.fontWeight,
          },
        ],
        'title-md': [
          `${tokens.typography.titleMd.fontSize}px`,
          {
            lineHeight: `${tokens.typography.titleMd.lineHeight}px`,
            letterSpacing: `${tokens.typography.titleMd.letterSpacing}px`,
            fontWeight: tokens.typography.titleMd.fontWeight,
          },
        ],
        'body-md': [
          `${tokens.typography.bodyMd.fontSize}px`,
          {
            lineHeight: `${tokens.typography.bodyMd.lineHeight}px`,
            letterSpacing: `${tokens.typography.bodyMd.letterSpacing}px`,
            fontWeight: tokens.typography.bodyMd.fontWeight,
          },
        ],
        'body-sm': [
          `${tokens.typography.bodySm.fontSize}px`,
          {
            lineHeight: `${tokens.typography.bodySm.lineHeight}px`,
            letterSpacing: `${tokens.typography.bodySm.letterSpacing}px`,
            fontWeight: tokens.typography.bodySm.fontWeight,
          },
        ],
        'label-lg': [
          `${tokens.typography.labelLg.fontSize}px`,
          {
            lineHeight: `${tokens.typography.labelLg.lineHeight}px`,
            letterSpacing: `${tokens.typography.labelLg.letterSpacing}px`,
            fontWeight: tokens.typography.labelLg.fontWeight,
          },
        ],
        'label-sm': [
          `${tokens.typography.labelSm.fontSize}px`,
          {
            lineHeight: `${tokens.typography.labelSm.lineHeight}px`,
            letterSpacing: `${tokens.typography.labelSm.letterSpacing}px`,
            fontWeight: tokens.typography.labelSm.fontWeight,
          },
        ],
        'mono-md': [
          `${tokens.typography.monoMd.fontSize}px`,
          {
            lineHeight: `${tokens.typography.monoMd.lineHeight}px`,
            letterSpacing: `${tokens.typography.monoMd.letterSpacing}px`,
            fontWeight: tokens.typography.monoMd.fontWeight,
          },
        ],
      },
      minWidth: {
        touch: `${tokens.layout.minTouchTarget}px`,
      },
      minHeight: {
        touch: `${tokens.layout.minTouchTarget}px`,
      },
      width: {
        'admin-sidebar': `${tokens.layout.adminSidebarWidth}px`,
      },
    },
  },
};
