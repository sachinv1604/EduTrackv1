import { Platform } from 'react-native';

/**
 * Refleeto Design System — Carbon Pro Dark
 * Inspired by Linear, Vercel, and Apple HIG.
 * Zero purple gradients. Crisp neutral carbon, platinum ink,
 * Refleeto amber & live emerald precision accents.
 */
export const COLORS = {
  // Interactive & Semantic Accents
  primary: '#3B82F6',        // Crisp System Blue — links, focus rings
  primaryDark: '#2563EB',
  primaryMuted: 'rgba(59, 130, 246, 0.12)',
  primaryBorder: 'rgba(59, 130, 246, 0.28)',

  secondary: '#10B981',      // Emerald 500 — Live transit, verified, paid
  secondaryMuted: 'rgba(16, 185, 129, 0.12)',
  secondaryBorder: 'rgba(16, 185, 129, 0.28)',

  accent: '#F59E0B',         // Refleeto Signal Amber — Brand pin, pending, schedule
  accentMuted: 'rgba(245, 158, 11, 0.12)',
  accentBorder: 'rgba(245, 158, 11, 0.28)',

  error: '#EF4444',          // Rose Red — Destructive, end trip, errors
  errorMuted: 'rgba(239, 68, 68, 0.12)',
  errorBorder: 'rgba(239, 68, 68, 0.28)',

  success: '#10B981',

  // Neutral Carbon Canvas & Surfaces
  background: '#09090B',     // Zinc 950 — deep neutral carbon
  surface: '#121215',        // Zinc 900 — primary container surface
  surfaceElevated: '#1A1A1F',// Zinc 850 — modals, segmented bars, hover
  surfaceInput: '#141418',   // Crisp input field background

  // High-Contrast CTA (Vercel / Linear signature primary button)
  ctaBg: '#F4F4F5',
  ctaText: '#09090B',

  // Typography Hierarchy
  text: '#FAFAFA',           // Primary ink
  textMuted: '#A1A1AA',      // Secondary body / descriptions
  textDim: '#71717A',        // Tertiary labels / inactive states
  textSubtle: '#52525B',     // Placeholders / disabled

  // Hairline Borders & Dividers
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.15)',
  borderSubtle: 'rgba(255, 255, 255, 0.05)',

  // Base Constants (kept for full compatibility)
  white: '#FFFFFF',
  black: '#000000',
  glass: 'rgba(255, 255, 255, 0.05)',
};

// Strict 4px / 8px Spacing Scale
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const RADIUS = {
  xs: 6,
  sm: 8,
  md: 10,
  lg: 14,
  xl: 18,
  full: 9999,
};

// Max 2 Fonts: System Sans + System Monospace for telemetry/codes
export const FONTS = {
  mono: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
};
