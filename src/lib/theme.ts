export type ColorScheme = 'light' | 'dark';
export type ThemeMode = 'system' | 'light' | 'dark';

export interface ThemeColors {
  background: string;
  card: string;
  cardAlt: string;
  text: string;
  textMuted: string;
  textFaint: string;
  border: string;
  primary: string;
  accent: string;
  primaryText: string;
  income: string;
  incomeBg: string;
  expense: string;
  expenseBg: string;
  warning: string;
  tabBar: string;
  shadow: string;
}

export const lightColors: ThemeColors = {
  background: '#F3F5FC',
  card: '#FFFFFF',
  cardAlt: '#EBEEFA',
  text: '#12163B',
  textMuted: '#5A6286',
  textFaint: '#8B93B8',
  border: '#D9DFF4',
  primary: '#5B4FE8',
  accent: '#0891B2',
  primaryText: '#FFFFFF',
  income: '#0E9F6E',
  incomeBg: '#E6F7F0',
  expense: '#E5305F',
  expenseBg: '#FCE9EE',
  warning: '#C7740A',
  tabBar: '#FFFFFF',
  shadow: 'rgba(24, 28, 70, 0.12)',
};

export const darkColors: ThemeColors = {
  background: '#04050D',
  card: '#0C0F1F',
  cardAlt: '#151A33',
  text: '#E9EDFF',
  textMuted: '#98A1C8',
  textFaint: '#4E557D',
  border: '#232B4E',
  primary: '#7C5CFF',
  accent: '#22D3EE',
  primaryText: '#FFFFFF',
  income: '#2EE6A8',
  incomeBg: '#071F19',
  expense: '#FF5D73',
  expenseBg: '#2A0A12',
  warning: '#FFC95C',
  tabBar: '#070912',
  shadow: 'rgba(0, 0, 0, 0.55)',
};

export function colorsForScheme(scheme: ColorScheme): ThemeColors {
  return scheme === 'dark' ? darkColors : lightColors;
}

export const GLOW = {
  hero: '0 12px 44px rgba(124, 92, 255, 0.38)',
  button: '0 8px 26px rgba(124, 92, 255, 0.42)',
  card: '0 10px 30px rgba(0, 0, 0, 0.18)',
};

export function heroGradient(colors: ThemeColors): string {
  return `linear-gradient(135deg, ${colors.primary} 0%, ${colors.accent} 100%)`;
}
