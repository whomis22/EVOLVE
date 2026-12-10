/** Account themes. Women's accounts are pink, men's are blue. Everything else is shared. */
export type AccountTheme = 'pink' | 'blue';

export const Accents = {
  pink: {
    accent: '#FF4FB2',
    accentSoft: '#FF8FD0',
    accentDim: 'rgba(255, 79, 178, 0.16)',
    accentGlow: 'rgba(255, 79, 178, 0.45)',
    onAccent: '#1A0010',
  },
  blue: {
    accent: '#3BA7FF',
    accentSoft: '#8CCBFF',
    accentDim: 'rgba(59, 167, 255, 0.16)',
    accentGlow: 'rgba(59, 167, 255, 0.45)',
    onAccent: '#00101F',
  },
} as const;

export const Base = {
  background: '#000000',
  card: '#121214',
  cardRaised: '#1A1A1D',
  border: '#26262A',
  text: '#FFFFFF',
  textSecondary: '#A1A1A8',
  textMuted: '#6B6B73',
  danger: '#FF5A5F',
  gold: '#FFC44D',
  success: '#4ADE80',
} as const;

export type Palette = typeof Base & {
  accent: string;
  accentSoft: string;
  accentDim: string;
  accentGlow: string;
  onAccent: string;
};

export function paletteFor(theme: AccountTheme): Palette {
  return { ...Base, ...Accents[theme] };
}

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const Type = {
  display: { fontSize: 30, fontWeight: '700' as const, letterSpacing: -0.5 },
  title: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
  heading: { fontSize: 17, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '500' as const },
  label: { fontSize: 13, fontWeight: '600' as const },
  caption: { fontSize: 11, fontWeight: '500' as const },
  stat: { fontSize: 20, fontWeight: '700' as const },
};

export const MaxContentWidth = 520;
