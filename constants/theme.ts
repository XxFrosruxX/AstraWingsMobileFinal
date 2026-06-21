import { Platform } from 'react-native';

const tintColorLight = '#6D28D9'; // Vibrant Electric Purple
const tintColorDark = '#A78BFA';  // Luminous Purple for dark mode readability

export const Colors = {
  light: {
    background: '#FAFAFA', // Pure minimalist off-white
    card: '#FFFFFF',       // Crisp white for flat bento cards
    text: '#171717',       // Deep black for high contrast
    textSecondary: '#737373', // Muted gray
    primary: tintColorLight,
    primaryLight: '#EDE9FE', // Soft purple tint
    border: '#E5E5E5',       // Subtle border for flat cards
    icon: '#737373',
    iconActive: tintColorLight,
    danger: '#EF4444',
    success: '#10B981',
    overlay: 'rgba(0, 0, 0, 0.4)',
    tabIconDefault: '#737373',
    tabIconSelected: tintColorLight,
  },
  dark: {
    background: '#0A0A0A', // Deep pure black
    card: '#171717',       // Elevated black for cards
    text: '#FAFAFA',       // Crisp white text
    textSecondary: '#A3A3A3', // Muted light gray
    primary: tintColorDark,
    primaryLight: 'rgba(139, 92, 246, 0.15)',
    border: '#262626',
    icon: '#A3A3A3',
    iconActive: tintColorDark,
    danger: '#F87171',
    success: '#34D399',
    overlay: 'rgba(0, 0, 0, 0.75)',
    tabIconDefault: '#A3A3A3',
    tabIconSelected: tintColorDark,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

export type ColorblindModeType = 'none' | 'protanopia' | 'tritanopia' | 'achromatopsia';

export const ColorblindOverrides = {
  protanopia: {
    light: { danger: '#D97706', success: '#0D9488' }, // Orange and Teal
    dark: { danger: '#FBBF24', success: '#2DD4BF' },
  },
  tritanopia: {
    light: { primary: '#DC2626', iconActive: '#DC2626', tabIconSelected: '#DC2626', primaryLight: '#FEE2E2' }, // Red instead of Purple
    dark: { primary: '#F87171', iconActive: '#F87171', tabIconSelected: '#F87171', primaryLight: 'rgba(239, 68, 68, 0.15)' },
  },
  achromatopsia: {
    light: { primary: '#525252', danger: '#171717', success: '#737373', iconActive: '#525252', tabIconSelected: '#525252', primaryLight: '#E5E5E5' }, // Grays
    dark: { primary: '#A3A3A3', danger: '#FAFAFA', success: '#525252', iconActive: '#A3A3A3', tabIconSelected: '#A3A3A3', primaryLight: 'rgba(163, 163, 163, 0.15)' },
  }
};
