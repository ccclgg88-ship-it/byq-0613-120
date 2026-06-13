export const USER_COLORS = [
  '#A855F7',
  '#22D3EE',
  '#F472B6',
  '#34D399',
  '#FBBF24',
  '#FB923C',
  '#818CF8',
  '#F87171',
  '#38BDF8',
  '#4ADE80',
];

export const STICKERS = [
  '✨',
  '💡',
  '🎨',
  '🚀',
  '🔥',
  '⭐',
  '🌈',
  '🎯',
  '💎',
  '🎪',
  '🦄',
  '🍀',
  '🎭',
  '🔮',
  '⚡',
  '🌙',
  '☀️',
  '🌸',
  '🎵',
  '📌',
];

export const RECT_COLORS = [
  'rgba(168, 85, 247, 0.35)',
  'rgba(34, 211, 238, 0.35)',
  'rgba(244, 114, 182, 0.35)',
  'rgba(52, 211, 153, 0.35)',
  'rgba(251, 191, 36, 0.35)',
  'rgba(129, 140, 248, 0.35)',
  'rgba(251, 146, 60, 0.35)',
  'rgba(56, 189, 248, 0.35)',
];

export function pickUserColor(seed: number): string {
  return USER_COLORS[seed % USER_COLORS.length];
}

export function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
