export const theme = {
  bg: '#0A0F24',
  card: '#141B35',
  cardBorder: 'rgba(99, 102, 241, 0.18)',
  cardGlow: 'rgba(99, 102, 241, 0.08)',
  primary: '#6366F1',
  primaryLight: 'rgba(99, 102, 241, 0.15)',
  cyan: '#22D3EE',
  cyanLight: 'rgba(34, 211, 238, 0.12)',
  textPrimary: '#F0F4FF',
  textSecondary: '#8892B0',
  textMuted: '#4A5568',
  success: '#10B981',
  error: '#EF4444',
  warning: '#F59E0B',
  divider: 'rgba(255,255,255,0.06)',
};

export const CATEGORY_CONFIG: Record<string, { emoji: string; color: string; glow: string }> = {
  'Food & Dining':     { emoji: '\u{1F354}', color: '#FF6B6B', glow: 'rgba(255,107,107,0.15)' },
  Transport:           { emoji: '\u{1F697}', color: '#22D3EE', glow: 'rgba(34,211,238,0.15)' },
  Shopping:            { emoji: '\u{1F6D2}', color: '#FFB347', glow: 'rgba(255,179,71,0.15)' },
  Entertainment:       { emoji: '\u{1F4FA}', color: '#A78BFA', glow: 'rgba(167,139,250,0.15)' },
  'Bills & Utilities': { emoji: '\u{1F4C4}', color: '#60A5FA', glow: 'rgba(96,165,250,0.15)' },
  Health:              { emoji: '\u{1F48A}', color: '#34D399', glow: 'rgba(52,211,153,0.15)' },
  Travel:              { emoji: '\u2708\uFE0F', color: '#F472B6', glow: 'rgba(244,114,182,0.15)' },
  Other:               { emoji: '\u{1F4E6}', color: '#94A3B8', glow: 'rgba(148,163,184,0.15)' },
};
